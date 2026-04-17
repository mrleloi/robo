import { AccountRequestEntity } from '@persistence/entities/account/account-request.entity';
import { AccountRequestStatus } from '@persistence/entities/enums';
import {
  PortfolioRequestNotFoundError,
  RequestAlreadyProcessedError,
} from '@core/domain/portfolio-request/errors';
import { PortfolioRequestValidationService } from '@core/domain/portfolio-request/services';
import type { PortfolioRequestRepositoryPort } from '../ports';

/**
 * Finds a portfolio request and validates it can transition to the target status.
 * Throws PortfolioRequestNotFoundError if not found.
 * Throws RequestAlreadyProcessedError if in a final status.
 */
export async function findAndValidatePortfolioRequest(
  repository: PortfolioRequestRepositoryPort,
  requestId: string,
  targetStatus: AccountRequestStatus,
): Promise<AccountRequestEntity> {
  const request = await repository.findById(requestId);

  if (!request) {
    throw new PortfolioRequestNotFoundError(requestId);
  }

  if (
    PortfolioRequestValidationService.isFinalStatus(
      request.status as AccountRequestStatus,
    )
  ) {
    throw new RequestAlreadyProcessedError(requestId);
  }

  PortfolioRequestValidationService.validateStatusTransition(
    request.status as AccountRequestStatus,
    targetStatus,
  );

  return request;
}
