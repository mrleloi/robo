import { AccountRequestEntity } from '@persistence/entities/account/account-request.entity';
import { AccountRequestStatus } from '@persistence/entities/enums';
import { WithdrawRequestNotFoundError } from '@core/domain/withdraw-request/errors';
import { WithdrawValidationService } from '@core/domain/withdraw-request/services';
import type { WithdrawRequestRepositoryPort } from '../ports/withdraw-request-repository.port';

export interface ValidatedRequest {
  request: AccountRequestEntity;
  currentStatus: AccountRequestStatus;
}

/**
 * Finds a withdraw request by ID and validates the status transition.
 * Throws WithdrawRequestNotFoundError if not found.
 */
export async function findAndValidateWithdrawRequest(
  repository: WithdrawRequestRepositoryPort,
  requestId: string,
  targetStatus: AccountRequestStatus,
): Promise<ValidatedRequest> {
  const request = await repository.findById(requestId);
  if (!request) {
    throw new WithdrawRequestNotFoundError(requestId);
  }

  const currentStatus = request.status as AccountRequestStatus;
  WithdrawValidationService.validateStatusTransition(
    currentStatus,
    targetStatus,
  );

  return { request, currentStatus };
}
