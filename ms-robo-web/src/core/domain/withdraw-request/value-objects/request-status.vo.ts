import { ValueObject } from '@core/domain/shared';
import { AccountRequestStatus } from '@persistence/entities/enums';
import { InvalidStatusTransitionError } from '../errors';
import {
  WITHDRAW_TRANSITIONS,
  WITHDRAW_CANCELLABLE_STATUSES,
} from '../services';
import { STATUS_DISPLAY_NAMES } from '@core/domain/shared/services/base-status-validation.service';

interface RequestStatusProps {
  value: AccountRequestStatus;
}

/**
 * Request Status Value Object
 *
 * Represents the status of a withdraw request with transition validation.
 */
export class RequestStatus extends ValueObject<RequestStatusProps> {
  private constructor(props: RequestStatusProps) {
    super(props);
  }

  get value(): AccountRequestStatus {
    return this.props.value;
  }

  get displayName(): string {
    return STATUS_DISPLAY_NAMES[this.props.value] ?? this.props.value;
  }

  /**
   * Create a new RequestStatus
   */
  static create(status: AccountRequestStatus): RequestStatus {
    return new RequestStatus({ value: status });
  }

  /**
   * Create initial draft status
   */
  static draft(): RequestStatus {
    return new RequestStatus({ value: AccountRequestStatus.DRAFT });
  }

  /**
   * Check if can transition to target status
   */
  canTransitionTo(targetStatus: AccountRequestStatus): boolean {
    const allowedTransitions = WITHDRAW_TRANSITIONS[this.props.value] ?? [];
    return allowedTransitions.includes(targetStatus);
  }

  /**
   * Transition to a new status (returns new instance)
   */
  transitionTo(targetStatus: AccountRequestStatus): RequestStatus {
    if (!this.canTransitionTo(targetStatus)) {
      throw new InvalidStatusTransitionError(this.props.value, targetStatus);
    }
    return new RequestStatus({ value: targetStatus });
  }

  /**
   * Check if this is a final status
   */
  isFinal(): boolean {
    return (
      this.props.value === AccountRequestStatus.COMPLETED ||
      this.props.value === AccountRequestStatus.REJECTED ||
      this.props.value === AccountRequestStatus.CANCELLED ||
      this.props.value === AccountRequestStatus.FAILED
    );
  }

  /**
   * Check if this request can be cancelled
   */
  canBeCancelled(): boolean {
    return WITHDRAW_CANCELLABLE_STATUSES.includes(this.props.value);
  }

  /**
   * Check if this is pending approval
   */
  isPendingApproval(): boolean {
    return this.props.value === AccountRequestStatus.PENDING_APPROVAL;
  }

  /**
   * Check if this is a draft
   */
  isDraft(): boolean {
    return this.props.value === AccountRequestStatus.DRAFT;
  }
}
