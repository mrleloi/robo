import { AccountRequestStatus } from '@persistence/entities/enums';
import { FundDepositDetails } from '@persistence/entities/account/account-request.entity';
import { AccountRequestEntity } from '@persistence/entities/account';
import { FundingValidationService } from '@core/domain/funding-request/services';
import { FundingRequestListItem } from './get-funding-requests/get-funding-requests.result';

/**
 * Maps an AccountRequest entity to a FundingRequestListItem DTO.
 * This function is shared between get-funding-requests and get-pending-funding-approvals handlers.
 */
export function mapToFundingRequestListItem(
  request: AccountRequestEntity,
): FundingRequestListItem {
  const status = request.status as AccountRequestStatus;
  const details = request.details as FundDepositDetails | undefined;

  return {
    id: request.id,
    accountId: request.accountId,
    accountName: request.account?.name ?? undefined,
    requestDate: request.requestDate,
    status,
    statusDisplayName: FundingValidationService.getStatusDisplayName(status),
    amount: request.amount?.toString(),
    currency: request.currency ?? undefined,
    attachmentName: details?.attachmentName,
    createdAt: request.createdAt,
  };
}
