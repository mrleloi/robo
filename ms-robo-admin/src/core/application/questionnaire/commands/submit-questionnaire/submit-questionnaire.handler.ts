import { Inject, Injectable } from '@nestjs/common';
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { DataSource } from 'typeorm';
import { PinoLogger } from 'nestjs-pino';
import {
  SubmitQuestionnaireCommand,
  GoalSetupInput,
} from './submit-questionnaire.command';
import { SubmitQuestionnaireResult } from './submit-questionnaire.result';
import { QuestionRepositoryPort } from '../../ports/question-repository.port';
import { SubmissionRepositoryPort } from '../../ports/submission-repository.port';
import {
  QUESTION_REPOSITORY,
  SUBMISSION_REPOSITORY,
  ACCOUNT_REPOSITORY,
  PORTFOLIO_REPOSITORY,
  AGENT_REPOSITORY,
  BRANCH_REPOSITORY,
  USER_REPOSITORY,
  CLIENT_REPOSITORY,
  ID_GENERATOR,
  GOAL_REPOSITORY,
  PORTFOLIO_DETAIL_REPOSITORY,
} from '@shared/constants/injection-tokens';
import {
  QuestionNotFoundError,
  InvalidAnswerError,
  MaxApprovedPortfoliosReachedError,
  NoDefaultAccountGroupError,
  NoAgentForCompanyError,
  MaxAccountsPerUserError,
  DuplicateRiskLevelError,
} from '@core/domain/questionnaire/errors';
import {
  UserNotFoundError,
  NoBranchForCompanyError,
} from '@core/domain/identity/errors/identity.errors';
import { ScoringService } from '@core/domain/questionnaire/services/scoring.service';
import { RiskProfile } from '@core/domain/questionnaire/value-objects/risk-profile.vo';
import { QuestionEntity } from '@persistence/entities/questionnaire/question.entity';
import { AccountEntity, EntityStatus } from '@persistence/entities';
import {
  AccountRepository,
  AccountGroupRepository,
  ClientRepository,
  ClientAccountRepository,
} from '@persistence/repositories/abstracts/account.repository';
import {
  AgentRepository,
  BranchRepository,
} from '@persistence/repositories/abstracts/organization.repository';
import { RoleRepository } from '@persistence/repositories/abstracts/role.repository';
import { PortfolioPort } from '@core/application/portfolio-request/ports/portfolio.port';
import { PortfolioDetailPort } from '@core/application/portfolio-request/ports/portfolio-detail.port';
import { GoalPort } from '@core/application/portfolio-request/ports/goal.port';
import { PortfolioRequestValidationService } from '@core/domain/portfolio-request/services/portfolio-request-validation.service';
import { RiskLevel } from '@persistence/entities/enums/holdings.enum';
import Decimal from 'decimal.js';
import { UserRepositoryPort } from '@core/application/identity/ports/user-repository.port';
import { IdGeneratorPort } from '@core/application/shared/ports/id-generator.port';
import { EntityTypes } from '@core/domain/shared/entity-types';
import { UserRegistrationService } from '@core/domain/identity/services/user-registration.service';

const MAX_APPROVED_PORTFOLIOS = 3;
const RISK_PROFILE_GOAL = 'RISK_PROFILE';

// Confirmation question names - if answered "yes", overrides to Conservative
const CONFIRMATION_QUESTION_NAMES = [
  'Asset Dependency Confirmation',
  'Capital Protection Confirmation',
];

@Injectable()
@CommandHandler(SubmitQuestionnaireCommand)
export class SubmitQuestionnaireHandler
  implements
    ICommandHandler<SubmitQuestionnaireCommand, SubmitQuestionnaireResult>
{
  constructor(
    @Inject(QUESTION_REPOSITORY)
    private readonly questionRepository: QuestionRepositoryPort,
    @Inject(SUBMISSION_REPOSITORY)
    private readonly submissionRepository: SubmissionRepositoryPort,
    @Inject(ACCOUNT_REPOSITORY)
    private readonly accountRepository: AccountRepository,
    @Inject(AGENT_REPOSITORY)
    private readonly agentRepository: AgentRepository,
    @Inject(BRANCH_REPOSITORY)
    private readonly branchRepository: BranchRepository,
    @Inject(PORTFOLIO_REPOSITORY)
    private readonly portfolioRepository: PortfolioPort,
    @Inject(PORTFOLIO_DETAIL_REPOSITORY)
    private readonly portfolioDetailRepository: PortfolioDetailPort,
    @Inject(GOAL_REPOSITORY)
    private readonly goalRepository: GoalPort,
    @Inject(USER_REPOSITORY)
    private readonly userRepository: UserRepositoryPort,
    @Inject(CLIENT_REPOSITORY)
    private readonly clientRepository: ClientRepository,
    @Inject(ID_GENERATOR)
    private readonly idGenerator: IdGeneratorPort,
    private readonly accountGroupRepository: AccountGroupRepository,
    private readonly clientAccountRepository: ClientAccountRepository,
    private readonly roleRepository: RoleRepository,
    private readonly dataSource: DataSource,
    private readonly logger: PinoLogger,
  ) {
    this.logger.setContext(SubmitQuestionnaireHandler.name);
  }

  async execute(
    command: SubmitQuestionnaireCommand,
  ): Promise<SubmitQuestionnaireResult> {
    this.logger.info(
      { userId: command.userId, questionGoal: command.questionGoal },
      'Starting questionnaire submission',
    );

    // Step 1: Validate all questions exist (outside transaction - read-only)
    const questions = await this.validateAndGetQuestions(command.answers);

    // Step 2: Calculate risk profile if this is a risk profile questionnaire
    let riskProfile: RiskProfile | null = null;
    let riskLevel: RiskLevel | null = null;

    if (command.questionGoal === RISK_PROFILE_GOAL) {
      riskProfile = this.calculateRiskProfile(command.answers, questions);
      riskLevel = PortfolioRequestValidationService.riskProfileToRiskLevel(
        riskProfile.type,
      );

      // Step 3: Validate BEFORE creating any data (BR-1: max 3 accounts, no duplicate riskLevel)
      await this.validateProfileTypeForUser(command.userId, riskLevel);

      this.logger.info(
        { userId: command.userId, riskProfile: riskProfile.type, riskLevel },
        'Risk profile calculated and validated',
      );
    }

    // Step 4: Execute all data mutations within a transaction
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      // Create account for the portfolio
      const account = await this.createAccountForPortfolio(command.userId);

      // Create submission with accountId
      const submission = await this.submissionRepository.create({
        userId: command.userId,
        accountId: account.id,
        questionGoal: command.questionGoal,
        answerDate: new Date(),
      });

      // Create answers
      const answersData = command.answers.map((answer) => ({
        submissionId: submission.id,
        questionId: answer.questionId,
        answer: answer.answer,
      }));

      await this.submissionRepository.createAnswers(answersData);

      // For RISK_PROFILE questionnaire, auto-create portfolio
      if (command.questionGoal === RISK_PROFILE_GOAL && riskProfile) {
        const portfolio = await this.createPortfolio(
          command.userId,
          submission.id,
          riskProfile,
          account,
          command.goalSetup,
        );

        // Update submission with portfolioId
        await this.submissionRepository.update(submission.id, {
          portfolioId: portfolio.id,
        });

        await queryRunner.commitTransaction();

        this.logger.info(
          {
            userId: command.userId,
            submissionId: submission.id,
            portfolioId: portfolio.id,
          },
          'Questionnaire submission completed with portfolio',
        );

        return new SubmitQuestionnaireResult(
          submission,
          riskProfile,
          portfolio,
        );
      }

      await queryRunner.commitTransaction();

      this.logger.info(
        { userId: command.userId, submissionId: submission.id },
        'Questionnaire submission completed',
      );

      return new SubmitQuestionnaireResult(submission, riskProfile);
    } catch (error) {
      await queryRunner.rollbackTransaction();

      this.logger.error(
        { error, userId: command.userId },
        'Failed to submit questionnaire, transaction rolled back',
      );

      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  private async createAccountForPortfolio(
    userId: string,
  ): Promise<AccountEntity> {
    // 1. Get user with relations
    const userWithRelations =
      await this.userRepository.findByIdWithRelations(userId);
    if (!userWithRelations) {
      throw new UserNotFoundError(userId);
    }

    // 2. Get user's role to determine type
    const role = await this.roleRepository.findById(
      userWithRelations.user.roleId,
    );
    if (!role) {
      throw new Error(`Role ${userWithRelations.user.roleId} not found`);
    }

    // 3. Get default account group
    const accountGroup = await this.accountGroupRepository.findDefault();
    if (!accountGroup) {
      throw new NoDefaultAccountGroupError();
    }

    // 4. Get agentId based on user type
    let agentId: string;
    if (UserRegistrationService.isAgentUserType(role.userType)) {
      // For agent users, get their own agent
      if (!userWithRelations.agent?.id) {
        throw new Error(`User ${userId} has no agent assigned`);
      }
      agentId = userWithRelations.agent.id;
    } else {
      // For client users (and admin), get default agent from company
      const defaultAgent = await this.getDefaultAgentForCompany(
        userWithRelations.user.companyId,
      );
      agentId = defaultAgent.id;
    }

    // 5. Generate account ID
    const accountId = await this.idGenerator.generate(EntityTypes.ACCOUNT);

    // 6. Create account
    const accountName = UserRegistrationService.generateEntityNames({
      firstName: userWithRelations.user.firstName ?? undefined,
      lastName: userWithRelations.user.lastName ?? undefined,
      username: userWithRelations.user.username,
    }).accountName;

    const account = await this.accountRepository.create({
      id: accountId,
      agentId,
      name: accountName,
      accountGroupId: accountGroup.id,
      status: EntityStatus.ACTIVE,
    });

    // 7. For client users, create client-account junction
    if (UserRegistrationService.isClientUserType(role.userType)) {
      // Get client by user ID
      const client = await this.clientRepository.findByUser(userId);
      if (client) {
        const clientAccountId = await this.idGenerator.generate(
          EntityTypes.CLIENT_ACCOUNT,
        );
        await this.clientAccountRepository.create({
          id: clientAccountId,
          clientId: client.id,
          accountId: account.id,
          approveMode: 'Single',
          priority: 1,
        });
      }
    }

    return account;
  }

  private async getDefaultAgentForCompany(companyId: string) {
    // Find first branch for the company
    const branches = await this.branchRepository.findByCompany(companyId);
    if (branches.length === 0) {
      throw new NoBranchForCompanyError(companyId);
    }

    // Find first agent for the branch
    const agents = await this.agentRepository.findByBranch(branches[0].id);
    if (agents.length === 0) {
      throw new NoAgentForCompanyError(companyId);
    }

    return agents[0];
  }

  private async createPortfolio(
    userId: string,
    submissionId: string,
    riskProfile: RiskProfile,
    account: { id: string; agentId: string | null },
    goalSetup?: GoalSetupInput,
  ) {
    // 1. Get companyId from account -> agent -> branch
    const companyId = await this.getCompanyIdFromAccount(account);

    // 2. Check if max portfolios limit has been reached
    const portfolioCount = await this.portfolioRepository.countByUserId(userId);
    if (portfolioCount >= MAX_APPROVED_PORTFOLIOS) {
      throw new MaxApprovedPortfoliosReachedError(MAX_APPROVED_PORTFOLIOS);
    }

    // 3. Convert riskProfile to riskLevel
    const riskLevel = PortfolioRequestValidationService.riskProfileToRiskLevel(
      riskProfile.type,
    );

    // 4. Create new portfolio
    const portfolio = await this.portfolioRepository.create({
      companyId,
      riskLevel,
      name: goalSetup?.name ?? `Portfolio - ${submissionId}`,
      createdBy: userId,
    });

    // 5. FR-4.x: Copy portfolio details from model portfolio
    await this.copyPortfolioDetailsFromModel(
      portfolio.id,
      companyId,
      riskLevel,
      userId,
    );

    // 6. FR-2.x: Create goal if goalSetup is provided
    if (goalSetup) {
      await this.createGoal(portfolio.id, goalSetup, userId);
    }

    return portfolio;
  }

  /**
   * Copy portfolio details from the model portfolio (FR-4.x)
   */
  private async copyPortfolioDetailsFromModel(
    portfolioId: string,
    companyId: string,
    riskLevel: RiskLevel,
    userId: string,
  ): Promise<void> {
    // Find the model portfolio for this company and risk level
    const modelPortfolio =
      await this.portfolioRepository.findModelPortfolioByCompanyAndRiskLevel(
        companyId,
        riskLevel,
      );

    // If no model portfolio exists, log warning and skip
    if (!modelPortfolio) {
      this.logger.warn(
        { companyId, riskLevel, portfolioId },
        'No model portfolio found for company and risk level. User portfolio will have no details.',
      );
      return;
    }

    // If model portfolio has no details, log warning and skip
    if (!modelPortfolio.details || modelPortfolio.details.length === 0) {
      this.logger.warn(
        { companyId, riskLevel, modelPortfolioId: modelPortfolio.id },
        'Model portfolio exists but has no details. User portfolio will have no details.',
      );
      return;
    }

    // Copy details from model portfolio to user portfolio
    await this.portfolioDetailRepository.bulkCreate({
      portfolioId,
      details: modelPortfolio.details.map((detail) => ({
        lineId: detail.lineId,
        name: detail.name ?? undefined,
        instrumentId: detail.instrumentId ?? undefined,
        assetClass: detail.assetClass ?? undefined,
        market: detail.market ?? undefined,
        weightage: detail.weightage ?? undefined,
      })),
      createdBy: userId,
    });

    this.logger.info(
      {
        portfolioId,
        modelPortfolioId: modelPortfolio.id,
        detailsCount: modelPortfolio.details.length,
      },
      'Portfolio details copied from model portfolio',
    );
  }

  /**
   * Create a goal for the portfolio (FR-2.x)
   */
  private async createGoal(
    portfolioId: string,
    goalSetup: GoalSetupInput,
    userId: string,
  ): Promise<void> {
    await this.goalRepository.create({
      portfolioId,
      name: goalSetup.name,
      investmentPurpose: goalSetup.investmentPurpose,
      targetAmount: new Decimal(goalSetup.targetAmount),
      targetYear: goalSetup.targetYear,
      topUpAmount: goalSetup.topUpAmount
        ? new Decimal(goalSetup.topUpAmount)
        : undefined,
      annualContribution: goalSetup.annualContribution
        ? new Decimal(goalSetup.annualContribution)
        : undefined,
      contributionUntilYear: goalSetup.contributionUntilYear,
      withdrawalMethod: goalSetup.withdrawalMethod,
      withdrawalPeriodYears: goalSetup.withdrawalPeriodYears,
      createdBy: userId,
    });
  }

  private async getCompanyIdFromAccount(account: {
    agentId: string | null;
  }): Promise<string> {
    if (!account.agentId) {
      throw new Error('Account has no agent assigned');
    }

    const agent = await this.agentRepository.findById(account.agentId);
    if (!agent) {
      throw new Error(`Agent ${account.agentId} not found`);
    }

    const branch = await this.branchRepository.findById(agent.branchId);
    if (!branch) {
      throw new Error(`Branch ${agent.branchId} not found`);
    }

    return branch.companyId;
  }

  private async validateAndGetQuestions(
    answers: { questionId: string; answer: string }[],
  ): Promise<QuestionEntity[]> {
    const questions: QuestionEntity[] = [];

    for (const answer of answers) {
      const question = await this.questionRepository.findById(
        answer.questionId,
      );

      if (!question) {
        throw new QuestionNotFoundError(answer.questionId);
      }

      // Validate answer against options if applicable
      if (
        question.answerOptions &&
        question.answerOptions.length > 0 &&
        question.answerType !== 'TEXT'
      ) {
        const validValues = question.answerOptions.map((opt) => opt.value);
        if (!validValues.includes(answer.answer)) {
          throw new InvalidAnswerError(
            question.id,
            `Value must be one of: ${validValues.join(', ')}`,
          );
        }
      }

      questions.push(question);
    }

    return questions;
  }

  private calculateRiskProfile(
    answers: { questionId: string; answer: string }[],
    questions: QuestionEntity[],
  ): RiskProfile {
    // Map answers to the scoring service format
    const scoringAnswers = answers.map((answer) => {
      const question = questions.find((q) => q.id === answer.questionId);
      const isConfirmation = question?.name
        ? CONFIRMATION_QUESTION_NAMES.includes(question.name)
        : false;

      return {
        questionId: question?.id ?? '',
        value: answer.answer,
        isConfirmation,
      };
    });

    // Map questions for scoring
    const scoringQuestions = questions.map((q) => ({
      id: q.id,
      isConfirmation: q.name
        ? CONFIRMATION_QUESTION_NAMES.includes(q.name)
        : false,
      answerOptions: q.answerOptions?.map((opt) => ({
        value: opt.value,
        score: opt.score,
      })),
    }));

    return ScoringService.calculateRiskProfile(
      scoringAnswers,
      scoringQuestions,
    );
  }

  /**
   * Validates that a user can create a new profile with the given risk level.
   * BR-1: Max 3 accounts per user, each with different riskLevel.
   */
  private async validateProfileTypeForUser(
    userId: string,
    riskLevel: RiskLevel,
  ): Promise<void> {
    // Get all user's existing accounts with their portfolios
    const userAccounts =
      await this.accountRepository.findByUserIdWithPortfolios(userId);

    // Only count accounts with portfolios (questionnaire-created accounts)
    // This excludes initial accounts without linked portfolios
    const accountsWithPortfolios = userAccounts.filter(
      (account) => account.portfolio !== null,
    );

    // Check max 3 portfolio accounts per user
    if (accountsWithPortfolios.length >= MAX_APPROVED_PORTFOLIOS) {
      throw new MaxAccountsPerUserError(MAX_APPROVED_PORTFOLIOS);
    }

    // Check for duplicate riskLevel among existing portfolios
    for (const account of accountsWithPortfolios) {
      if (account.portfolio?.riskLevel === riskLevel) {
        throw new DuplicateRiskLevelError(riskLevel);
      }
    }
  }
}
