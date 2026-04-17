import { AccountRequestStatus } from '@persistence/entities/enums';
import { DomainException } from '@shared/exceptions';

/**
 * Shared display names for all account request statuses.
 * Used by all validation services and value objects that need
 * human-readable status labels.
 */
export const ACCOUNT_REQUEST_STATUS_DISPLAY_NAMES: Record<
  AccountRequestStatus,
  string
> = {
  [AccountRequestStatus.DRAFT]: 'Draft',
  [AccountRequestStatus.PENDING_USER_CONFIRMATION]: 'Pending User Confirmation',
  [AccountRequestStatus.PENDING_APPROVAL]: 'Pending Approval',
  [AccountRequestStatus.APPROVED]: 'Approved',
  [AccountRequestStatus.REJECTED]: 'Rejected',
  [AccountRequestStatus.PROCESSING]: 'Processing',
  [AccountRequestStatus.COMPLETED]: 'Completed',
  [AccountRequestStatus.CANCELLED]: 'Cancelled',
  [AccountRequestStatus.FAILED]: 'Failed',
};

export abstract class BaseRequestValidationService {
  protected abstract readonly validTransitions: Record<
    AccountRequestStatus,
    AccountRequestStatus[]
  >;
  protected abstract readonly cancellableStatuses: AccountRequestStatus[];

  protected abstract createInvalidTransitionError(
    currentStatus: AccountRequestStatus,
    targetStatus: AccountRequestStatus,
  ): DomainException;

  protected static readonly FINAL_STATUSES: AccountRequestStatus[] = [
    AccountRequestStatus.COMPLETED,
    AccountRequestStatus.REJECTED,
    AccountRequestStatus.CANCELLED,
    AccountRequestStatus.FAILED,
  ];

  validateStatusTransition(
    currentStatus: AccountRequestStatus,
    targetStatus: AccountRequestStatus,
  ): void {
    const allowed = this.validTransitions[currentStatus] ?? [];
    if (!allowed.includes(targetStatus)) {
      throw this.createInvalidTransitionError(currentStatus, targetStatus);
    }
  }

  canTransitionTo(
    currentStatus: AccountRequestStatus,
    targetStatus: AccountRequestStatus,
  ): boolean {
    const allowed = this.validTransitions[currentStatus] ?? [];
    return allowed.includes(targetStatus);
  }

  isFinalStatus(status: AccountRequestStatus): boolean {
    return BaseRequestValidationService.FINAL_STATUSES.includes(status);
  }

  canBeCancelled(status: AccountRequestStatus): boolean {
    return this.cancellableStatuses.includes(status);
  }

  getStatusDisplayName(status: AccountRequestStatus): string {
    return ACCOUNT_REQUEST_STATUS_DISPLAY_NAMES[status] ?? status;
  }

  getValidNextStatuses(
    currentStatus: AccountRequestStatus,
  ): AccountRequestStatus[] {
    return this.validTransitions[currentStatus] ?? [];
  }
}

export interface ValidationFacade {
  validateStatusTransition(
    currentStatus: AccountRequestStatus,
    targetStatus: AccountRequestStatus,
  ): void;
  canTransitionTo(
    currentStatus: AccountRequestStatus,
    targetStatus: AccountRequestStatus,
  ): boolean;
  isFinalStatus(status: AccountRequestStatus): boolean;
  canBeCancelled(status: AccountRequestStatus): boolean;
  getStatusDisplayName(status: AccountRequestStatus): string;
  getValidNextStatuses(
    currentStatus: AccountRequestStatus,
  ): AccountRequestStatus[];
}

export function createValidationFacade(
  instance: BaseRequestValidationService,
): ValidationFacade {
  return {
    validateStatusTransition: (c, t) => instance.validateStatusTransition(c, t),
    canTransitionTo: (c, t) => instance.canTransitionTo(c, t),
    isFinalStatus: (s) => instance.isFinalStatus(s),
    canBeCancelled: (s) => instance.canBeCancelled(s),
    getStatusDisplayName: (s) => instance.getStatusDisplayName(s),
    getValidNextStatuses: (s) => instance.getValidNextStatuses(s),
  };
}
