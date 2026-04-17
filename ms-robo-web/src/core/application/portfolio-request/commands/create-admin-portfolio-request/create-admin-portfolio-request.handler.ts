import { Inject, Injectable } from '@nestjs/common';
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { CreateAdminPortfolioRequestCommand } from './create-admin-portfolio-request.command';
import { CreateAdminPortfolioRequestResult } from './create-admin-portfolio-request.result';
import {
  PortfolioRequestRepositoryPort,
  PortfolioPort,
  PortfolioRequestNotificationPort,
} from '../../ports';
import { SubmissionRepositoryPort } from '@core/application/questionnaire/ports';
import {
  PORTFOLIO_REQUEST_REPOSITORY,
  PORTFOLIO_REPOSITORY,
  PORTFOLIO_REQUEST_NOTIFICATION,
  SUBMISSION_REPOSITORY,
} from '@shared/constants/injection-tokens';
import {
  AccountRequestStatus,
  AccountRequestType,
} from '@persistence/entities/enums';
import { ScoringService } from '@core/domain/questionnaire/services/scoring.service';
import {
  PortfolioNotFoundError,
  PortfolioRequestSubmissionNotFoundError,
  DuplicatePendingRequestError,
  NoPortfolioChangeRequiredError,
} from '@core/domain/portfolio-request/errors';
import type {
  PortfolioAssignmentDetails,
  RiskProfileInfo,
} from '@persistence/entities/account/account-request.entity';

// Confirmation question names - if answered "yes", overrides to Conservative
const CONFIRMATION_QUESTION_NAMES = [
  'Asset Dependency Confirmation',
  'Capital Protection Confirmation',
];

@Injectable()
@CommandHandler(CreateAdminPortfolioRequestCommand)
export class CreateAdminPortfolioRequestHandler
  implements
    ICommandHandler<
      CreateAdminPortfolioRequestCommand,
      CreateAdminPortfolioRequestResult
    >
{
  constructor(
    @Inject(PORTFOLIO_REQUEST_REPOSITORY)
    private readonly portfolioRequestRepository: PortfolioRequestRepositoryPort,
    @Inject(PORTFOLIO_REPOSITORY)
    private readonly portfolioRepository: PortfolioPort,
    @Inject(SUBMISSION_REPOSITORY)
    private readonly submissionRepository: SubmissionRepositoryPort,
    @Inject(PORTFOLIO_REQUEST_NOTIFICATION)
    private readonly notificationPort: PortfolioRequestNotificationPort,
  ) {}

  async execute(
    command: CreateAdminPortfolioRequestCommand,
  ): Promise<CreateAdminPortfolioRequestResult> {
    // Step 1: Find current portfolio with its linked submission
    const portfolioWithSubmission =
      await this.portfolioRepository.findByIdWithSubmission(
        command.portfolioId,
      );

    if (!portfolioWithSubmission) {
      throw new PortfolioNotFoundError(command.portfolioId);
    }

    const { portfolio: currentPortfolio, submission } = portfolioWithSubmission;

    if (!submission) {
      throw new PortfolioRequestSubmissionNotFoundError(
        `No submission found for portfolio ${command.portfolioId}`,
      );
    }

    // Step 2: Validate portfolio change is needed
    if (command.portfolioId === command.suggestedPortfolioId) {
      throw new NoPortfolioChangeRequiredError();
    }

    // Step 3: Get the suggested portfolio
    const suggestedPortfolio = await this.portfolioRepository.findById(
      command.suggestedPortfolioId,
    );

    if (!suggestedPortfolio) {
      throw new PortfolioNotFoundError(command.suggestedPortfolioId);
    }

    // Step 4: Determine request type (always CHANGE since we have current portfolio)
    const requestType = AccountRequestType.PORTFOLIO_CHANGE;

    // Step 5: Check for duplicate pending requests
    const hasPending = await this.portfolioRequestRepository.hasPendingRequest(
      command.accountId,
      requestType,
    );

    if (hasPending) {
      throw new DuplicatePendingRequestError(
        command.accountId,
        'portfolio change',
      );
    }

    // Step 6: Update answers in the submission
    await this.submissionRepository.updateAnswers(
      submission.id,
      command.answers,
      {
        updatedBy: command.createdBy,
        updatedIp: command.createdIp,
      },
    );

    // Step 7: Reload submission with updated answers to calculate risk profile
    const updatedSubmission =
      await this.submissionRepository.findByIdWithAnswers(submission.id);

    if (!updatedSubmission) {
      throw new PortfolioRequestSubmissionNotFoundError(submission.id);
    }

    // Step 8: Calculate risk profile from updated answers
    const riskProfile =
      this.calculateRiskProfileFromSubmission(updatedSubmission);

    // Step 9: Build the details object
    const details: PortfolioAssignmentDetails = {
      requestType: 'change',
      initiatedBy: 'admin',
      targetUserId: command.targetUserId,
      submissionId: submission.id,
      currentPortfolioId: command.portfolioId,
      currentRiskLevel: currentPortfolio.riskLevel,
      suggestedPortfolioId: command.suggestedPortfolioId,
      suggestedRiskLevel: suggestedPortfolio.riskLevel,
      riskProfile,
      reason: command.reason,
    };

    // Step 10: Create the request with PENDING_USER_CONFIRMATION status
    const request = await this.portfolioRequestRepository.create({
      accountId: command.accountId,
      requesterId: command.adminId,
      requestType,
      requestDate: new Date(),
      status: AccountRequestStatus.PENDING_USER_CONFIRMATION,
      details,
      createdBy: command.createdBy,
      createdIp: command.createdIp,
    });

    // Step 11: Send notifications
    await this.notificationPort.notifyAdminRequestCreated(request);
    await this.notificationPort.notifyPendingUserConfirmation(request);

    return new CreateAdminPortfolioRequestResult(
      request,
      command.targetUserId,
      suggestedPortfolio.id,
      suggestedPortfolio.riskLevel,
      true,
    );
  }

  private calculateRiskProfileFromSubmission(submission: {
    answers?: Array<{
      question?: {
        id: string;
        name: string | null;
        answerOptions?: Array<{ value: string; score?: number }> | null;
      };
      answer: string;
    }>;
    userOverride?: boolean;
  }): RiskProfileInfo {
    if (!submission.answers || submission.answers.length === 0) {
      // Default to balanced if no answers available
      return {
        type: 'BALANCED',
        score: 35,
        isOverridden: false,
      };
    }

    // Map answers for scoring
    const scoringAnswers = submission.answers.map((a) => ({
      questionId: a.question?.id ?? '',
      value: a.answer,
      isConfirmation: a.question?.name
        ? CONFIRMATION_QUESTION_NAMES.includes(a.question.name)
        : false,
    }));

    // Map questions for scoring
    const scoringQuestions = submission.answers
      .filter((a) => a.question)
      .map((a) => ({
        id: a.question!.id,
        isConfirmation: a.question!.name
          ? CONFIRMATION_QUESTION_NAMES.includes(a.question!.name)
          : false,
        answerOptions: a.question!.answerOptions?.map((opt) => ({
          value: opt.value,
          score: opt.score,
        })),
      }));

    const riskProfile = ScoringService.calculateRiskProfile(
      scoringAnswers,
      scoringQuestions,
    );

    return {
      type: riskProfile.type,
      score: riskProfile.score,
      isOverridden:
        riskProfile.isOverridden || submission.userOverride === true,
    };
  }
}
