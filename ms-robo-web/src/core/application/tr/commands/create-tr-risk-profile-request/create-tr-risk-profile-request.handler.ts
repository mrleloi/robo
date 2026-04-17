import { Inject, Injectable } from '@nestjs/common';
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { PinoLogger } from 'nestjs-pino';
import { CreateTrRiskProfileRequestCommand } from './create-tr-risk-profile-request.command';
import { CreateTrRiskProfileRequestResult } from './create-tr-risk-profile-request.result';
import { QuestionRepositoryPort } from '@core/application/questionnaire/ports/question-repository.port';
import { SubmissionRepositoryPort } from '@core/application/questionnaire/ports/submission-repository.port';
import {
  PortfolioRequestRepositoryPort,
  PortfolioPort,
  PortfolioRequestNotificationPort,
} from '@core/application/portfolio-request/ports';
import {
  QUESTION_REPOSITORY,
  SUBMISSION_REPOSITORY,
  PORTFOLIO_REQUEST_REPOSITORY,
  PORTFOLIO_REPOSITORY,
  PORTFOLIO_REQUEST_NOTIFICATION,
  USER_REPOSITORY,
} from '@shared/constants/injection-tokens';
import { UserRepositoryPort } from '@core/application/identity/ports/user-repository.port';
import { AccountRequestType } from '@persistence/entities/enums';
import { ScoringService } from '@core/domain/questionnaire/services/scoring.service';
import { RiskProfile } from '@core/domain/questionnaire/value-objects/risk-profile.vo';
import { PortfolioRequestValidationService } from '@core/domain/portfolio-request/services/portfolio-request-validation.service';
import {
  PortfolioAccountService,
  TrAccessService,
} from '@core/application/shared/services';
import { TrRequestHelper } from '@core/application/shared/services/tr-request.helper';
import { QuestionEntity } from '@persistence/entities/questionnaire/question.entity';
import type {
  PortfolioAssignmentDetails,
  RiskProfileInfo,
} from '@persistence/entities/account/account-request.entity';
import {
  QuestionNotFoundError,
  InvalidAnswerError,
} from '@core/domain/questionnaire/errors';

const RISK_PROFILE_GOAL = 'RISK_PROFILE';

const CONFIRMATION_QUESTION_NAMES = [
  'Asset Dependency Confirmation',
  'Capital Protection Confirmation',
];

@Injectable()
@CommandHandler(CreateTrRiskProfileRequestCommand)
export class CreateTrRiskProfileRequestHandler
  implements
    ICommandHandler<
      CreateTrRiskProfileRequestCommand,
      CreateTrRiskProfileRequestResult
    >
{
  constructor(
    @Inject(QUESTION_REPOSITORY)
    private readonly questionRepository: QuestionRepositoryPort,
    @Inject(SUBMISSION_REPOSITORY)
    private readonly submissionRepository: SubmissionRepositoryPort,
    @Inject(PORTFOLIO_REQUEST_REPOSITORY)
    private readonly portfolioRequestRepository: PortfolioRequestRepositoryPort,
    @Inject(PORTFOLIO_REPOSITORY)
    private readonly portfolioRepository: PortfolioPort,
    @Inject(PORTFOLIO_REQUEST_NOTIFICATION)
    private readonly notificationPort: PortfolioRequestNotificationPort,
    private readonly portfolioAccountService: PortfolioAccountService,
    private readonly trAccessService: TrAccessService,
    @Inject(USER_REPOSITORY)
    private readonly userRepository: UserRepositoryPort,
    private readonly logger: PinoLogger,
  ) {
    this.logger.setContext(CreateTrRiskProfileRequestHandler.name);
  }

  async execute(
    command: CreateTrRiskProfileRequestCommand,
  ): Promise<CreateTrRiskProfileRequestResult> {
    this.logger.info(
      {
        trUserId: command.trUserId,
        targetUserId: command.targetUserId,
      },
      'TR creating risk profile request for client',
    );

    // Step 1: Validate TR manages this client
    await TrRequestHelper.validateTrManagesClient(
      this.trAccessService,
      command.trUserId,
      command.targetUserId,
    );

    // Step 2: Validate all questions and answers
    const questions = await this.validateAndGetQuestions(command.answers);

    // Step 3: Calculate risk profile
    const riskProfile = this.calculateRiskProfile(command.answers, questions);
    const riskLevel = PortfolioRequestValidationService.riskProfileToRiskLevel(
      riskProfile.type,
    );

    // Step 4: Create account for target user
    const account =
      await this.portfolioAccountService.createAccountForPortfolio(
        command.targetUserId,
      );

    // Step 5: Create submission + answers (without portfolio)
    const submission = await this.submissionRepository.create({
      userId: command.targetUserId,
      accountId: account.id,
      questionGoal: RISK_PROFILE_GOAL,
      answerDate: new Date(),
    });

    const answersData = command.answers.map((answer) => ({
      submissionId: submission.id,
      questionId: answer.questionId,
      answer: answer.answer,
    }));

    await this.submissionRepository.createAnswers(answersData);

    // Step 6: Find model portfolio for the risk level
    const modelPortfolio = await TrRequestHelper.findModelPortfolio(
      this.userRepository,
      this.portfolioRepository,
      command.targetUserId,
      riskLevel,
    );

    // Step 7: Check for duplicate pending requests
    await TrRequestHelper.validateNoPendingRequest(
      this.portfolioRequestRepository,
      account.id,
      AccountRequestType.PORTFOLIO_ASSIGNMENT,
      'portfolio assignment',
    );

    // Step 8: Build risk profile info for the request details
    const riskProfileInfo: RiskProfileInfo = {
      type: riskProfile.type,
      score: riskProfile.score,
      isOverridden: false,
    };

    const details: PortfolioAssignmentDetails = {
      requestType: 'assignment',
      initiatedBy: 'tr',
      targetUserId: command.targetUserId,
      submissionId: submission.id,
      currentPortfolioId: null,
      currentRiskLevel: null,
      suggestedPortfolioId: modelPortfolio.id,
      suggestedRiskLevel: riskLevel,
      riskProfile: riskProfileInfo,
    };

    // Step 9: Create the portfolio request
    const request = await TrRequestHelper.createPortfolioRequest(
      this.portfolioRequestRepository,
      {
        accountId: account.id,
        requesterId: command.trUserId,
        requestType: AccountRequestType.PORTFOLIO_ASSIGNMENT,
        details,
        createdBy: command.createdBy,
        createdIp: command.createdIp,
      },
    );

    // Step 10: Send notifications
    await TrRequestHelper.notifyWithFallback(
      this.notificationPort,
      request,
      this.logger,
    );

    this.logger.info(
      {
        requestId: request.id,
        submissionId: submission.id,
        targetUserId: command.targetUserId,
        riskLevel,
      },
      'TR risk profile request created successfully',
    );

    return new CreateTrRiskProfileRequestResult(
      request.id,
      submission.id,
      command.targetUserId,
      riskLevel,
      riskProfile.type,
      request.status,
    );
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
}
