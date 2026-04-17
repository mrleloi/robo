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
  PORTFOLIO_REPOSITORY,
  AGENT_REPOSITORY,
  BRANCH_REPOSITORY,
  GOAL_REPOSITORY,
} from '@shared/constants/injection-tokens';
import {
  QuestionNotFoundError,
  InvalidAnswerError,
  MaxApprovedPortfoliosReachedError,
  MaxAccountsPerUserError,
  DuplicateRiskLevelError,
  QuestionnaireAlreadySubmittedError,
} from '@core/domain/questionnaire/errors';
import { ScoringService } from '@core/domain/questionnaire/services/scoring.service';
import { RiskProfile } from '@core/domain/questionnaire/value-objects/risk-profile.vo';
import { QuestionEntity } from '@persistence/entities/questionnaire/question.entity';
import { AccountRepository } from '@persistence/repositories/abstracts/account.repository';
import {
  AgentRepository,
  BranchRepository,
} from '@persistence/repositories/abstracts/organization.repository';
import { PortfolioPort } from '@core/application/portfolio-request/ports/portfolio.port';
import { GoalPort } from '@core/application/portfolio-request/ports/goal.port';
import { PortfolioRequestValidationService } from '@core/domain/portfolio-request/services/portfolio-request-validation.service';
import { RiskLevel } from '@persistence/entities/enums/holdings.enum';
import { PortfolioStatus } from '@persistence/entities/enums/portfolio.enum';
import Decimal from 'decimal.js';
import { PortfolioAccountService } from '@core/application/shared/services';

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
    @Inject(AGENT_REPOSITORY)
    private readonly agentRepository: AgentRepository,
    @Inject(BRANCH_REPOSITORY)
    private readonly branchRepository: BranchRepository,
    @Inject(PORTFOLIO_REPOSITORY)
    private readonly portfolioRepository: PortfolioPort,
    @Inject(GOAL_REPOSITORY)
    private readonly goalRepository: GoalPort,
    private readonly accountRepository: AccountRepository,
    private readonly portfolioAccountService: PortfolioAccountService,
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

    // Step 1.5: Enforce single RISK_PROFILE submission per user
    if (command.questionGoal === RISK_PROFILE_GOAL) {
      const existingSubmissions =
        await this.submissionRepository.findByUserAndGoal(
          command.userId,
          RISK_PROFILE_GOAL,
        );
      if (existingSubmissions.length > 0) {
        throw new QuestionnaireAlreadySubmittedError();
      }
    }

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
      const account =
        await this.portfolioAccountService.createAccountForPortfolio(
          command.userId,
        );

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
      userId,
      status: PortfolioStatus.DRAFT,
      isPrimary: true,
      createdBy: userId,
    });

    // 5. FR-4.x: Copy portfolio details from model portfolio
    await this.portfolioAccountService.copyPortfolioDetailsFromModel(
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

  private async validateProfileTypeForUser(
    userId: string,
    riskLevel: RiskLevel,
  ): Promise<void> {
    const userAccounts =
      await this.accountRepository.findByUserIdWithPortfolios(userId);

    const accountsWithPortfolios = userAccounts.filter(
      (account) => account.portfolio !== null,
    );

    if (accountsWithPortfolios.length >= MAX_APPROVED_PORTFOLIOS) {
      throw new MaxAccountsPerUserError(MAX_APPROVED_PORTFOLIOS);
    }

    for (const account of accountsWithPortfolios) {
      if (account.portfolio?.riskLevel === riskLevel) {
        throw new DuplicateRiskLevelError(riskLevel);
      }
    }
  }
}
