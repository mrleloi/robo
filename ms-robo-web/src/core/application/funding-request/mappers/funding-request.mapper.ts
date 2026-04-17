import type {
  AccountRequestEntity,
  FundDepositDetails,
} from '@persistence/entities/account/account-request.entity';
import { AccountRequestStatus } from '@persistence/entities/enums';
import { FundingValidationService } from '@core/domain/funding-request/services';
import type { FundingRequestListItem } from '../queries/get-funding-requests/get-funding-requests.result';

/**
 * Mapper for converting AccountRequestEntity to funding request DTOs.
 * Centralizes entity-to-DTO transformation logic for funding requests.
 */
export class FundingRequestMapper {
  /**
   * Maps entity to funding request list item.
   * Extracts attachment name from FundDepositDetails if present.
   */
  static toListItem(entity: AccountRequestEntity): FundingRequestListItem {
    const status = entity.status as AccountRequestStatus;
    const details = entity.details as FundDepositDetails | undefined;

    return {
      id: entity.id,
      accountId: entity.accountId,
      accountName: entity.account?.name ?? undefined,
      requestDate: entity.requestDate,
      status,
      statusDisplayName: FundingValidationService.getStatusDisplayName(status),
      amount: entity.amount?.toString(),
      currency: entity.currency ?? undefined,
      attachmentName: details?.attachmentName,
      createdAt: entity.createdAt,
    };
  }
}
