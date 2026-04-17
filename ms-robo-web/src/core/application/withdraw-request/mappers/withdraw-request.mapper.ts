import type { AccountRequestEntity } from '@persistence/entities/account/account-request.entity';
import { AccountRequestStatus } from '@persistence/entities/enums';
import { formatPersonName } from '@shared/utils';
import { WithdrawValidationService } from '@core/domain/withdraw-request/services';
import type { WithdrawRequestListItem } from '../queries/get-withdraw-requests/get-withdraw-requests.result';

/**
 * Mapper for converting AccountRequestEntity to withdraw request DTOs.
 * Centralizes entity-to-DTO transformation logic for withdraw requests.
 */
export class WithdrawRequestMapper {
  /**
   * Maps entity to basic list item (for pending approvals view).
   * Excludes approval-specific fields like approverId, approverName, etc.
   */
  static toListItem(entity: AccountRequestEntity): WithdrawRequestListItem {
    const status = entity.status as AccountRequestStatus;

    return {
      id: entity.id,
      accountId: entity.accountId,
      requesterId: entity.requesterId ?? '',
      requesterName: formatPersonName(
        entity.requester?.firstName,
        entity.requester?.lastName,
      ),
      requestType: entity.requestType as any,
      requestDate: entity.requestDate,
      status,
      statusDisplayName: WithdrawValidationService.getStatusDisplayName(status),
      amount: entity.amount?.toString(),
      currency: entity.currency ?? undefined,
      details: entity.details ?? undefined,
      expiresAt: entity.expiresAt ?? undefined,
      createdAt: entity.createdAt,
      updatedAt: entity.updatedAt ?? undefined,
    };
  }

  /**
   * Maps entity to detailed list item (for full request history view).
   * Includes all fields including approval workflow data.
   */
  static toDetailedListItem(
    entity: AccountRequestEntity,
  ): WithdrawRequestListItem {
    return {
      ...WithdrawRequestMapper.toListItem(entity),
      approverId: entity.approverId ?? undefined,
      approverName: formatPersonName(
        entity.approver?.firstName,
        entity.approver?.lastName,
      ),
      approvedAt: entity.approvedAt ?? undefined,
      rejectionReason: entity.rejectionReason ?? undefined,
      processedAt: entity.processedAt ?? undefined,
    };
  }
}
