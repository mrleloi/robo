import { PinoLogger } from 'nestjs-pino';
import { TrAccessService } from './tr-access.service';
import { UserRepositoryPort } from '@core/application/identity/ports/user-repository.port';
import {
  PortfolioRequestNotificationPort,
  PortfolioRequestRepositoryPort,
  PortfolioPort,
} from '@core/application/portfolio-request/ports';
import { AccountRequestEntity } from '@persistence/entities/account/account-request.entity';
import {
  AccountRequestStatus,
  AccountRequestType,
} from '@persistence/entities/enums';
import { DuplicatePendingRequestError } from '@core/domain/portfolio-request/errors';
import type { PortfolioAssignmentDetails } from '@persistence/entities/account/account-request.entity';

/**
 * Shared helper for TR request handlers.
 * Extracts common logic used by both CreateTrRiskProfileRequestHandler
 * and CreateTrStrategyChangeRequestHandler to reduce code duplication.
 */
export class TrRequestHelper {
  /**
   * Validates that a TR manages the specified client.
   * Delegates to TrAccessService.validateTrManagesClient.
   */
  static async validateTrManagesClient(
    trAccessService: TrAccessService,
    trUserId: string,
    targetUserId: string,
  ): Promise<void> {
    await trAccessService.validateTrManagesClient(trUserId, targetUserId);
  }

  /**
   * Retrieves the companyId for a given user.
   * Throws an error if the user is not found.
   */
  static async getCompanyId(
    userRepository: UserRepositoryPort,
    userId: string,
  ): Promise<string> {
    const user = await userRepository.findById(userId);

    if (!user) {
      throw new Error(`User ${userId} not found`);
    }

    return user.companyId;
  }

  /**
   * Sends a notification for a pending user confirmation, swallowing errors
   * and logging a warning if the notification fails.
   */
  static async notifyWithFallback(
    notificationPort: PortfolioRequestNotificationPort,
    request: AccountRequestEntity,
    logger: PinoLogger,
  ): Promise<void> {
    try {
      await notificationPort.notifyPendingUserConfirmation(request);
    } catch (error) {
      logger.warn(
        { error, requestId: request.id },
        'Failed to send notification, continuing',
      );
    }
  }

  /**
   * Finds a model portfolio for a given user's company and risk level.
   * Retrieves the user's companyId, then looks up the model portfolio.
   * Throws if the user or model portfolio is not found.
   */
  static async findModelPortfolio(
    userRepository: UserRepositoryPort,
    portfolioRepository: PortfolioPort,
    targetUserId: string,
    riskLevel: string,
  ) {
    const companyId = await TrRequestHelper.getCompanyId(
      userRepository,
      targetUserId,
    );
    const modelPortfolio =
      await portfolioRepository.findModelPortfolioByCompanyAndRiskLevel(
        companyId,
        riskLevel as any,
      );

    if (!modelPortfolio) {
      throw new Error(
        `No model portfolio found for company ${companyId} and risk level ${riskLevel}`,
      );
    }

    return modelPortfolio;
  }

  /**
   * Validates that no pending request exists for the given account and request type.
   * Throws DuplicatePendingRequestError if a pending request is found.
   */
  static async validateNoPendingRequest(
    portfolioRequestRepository: PortfolioRequestRepositoryPort,
    accountId: string,
    requestType: AccountRequestType,
    requestTypeLabel: string,
  ): Promise<void> {
    const hasPending = await portfolioRequestRepository.hasPendingRequest(
      accountId,
      requestType,
    );

    if (hasPending) {
      throw new DuplicatePendingRequestError(accountId, requestTypeLabel);
    }
  }

  /**
   * Creates a portfolio request with standard fields.
   */
  static async createPortfolioRequest(
    portfolioRequestRepository: PortfolioRequestRepositoryPort,
    params: {
      accountId: string;
      requesterId: string;
      requestType: AccountRequestType;
      details: PortfolioAssignmentDetails;
      createdBy: string;
      createdIp?: string;
    },
  ) {
    return portfolioRequestRepository.create({
      accountId: params.accountId,
      requesterId: params.requesterId,
      requestType: params.requestType,
      requestDate: new Date(),
      status: AccountRequestStatus.PENDING_USER_CONFIRMATION,
      details: params.details,
      createdBy: params.createdBy,
      createdIp: params.createdIp,
    });
  }
}
