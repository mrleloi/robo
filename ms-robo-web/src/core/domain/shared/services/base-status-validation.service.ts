import { AccountRequestStatus } from '@persistence/entities/enums';

/**
 * Display names for AccountRequestStatus values
 * Used across all domain validation services
 */
export const STATUS_DISPLAY_NAMES: Record<AccountRequestStatus, string> = {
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

/**
 * Final statuses that indicate a request has ended
 */
export const FINAL_STATUSES: AccountRequestStatus[] = [
  AccountRequestStatus.COMPLETED,
  AccountRequestStatus.REJECTED,
  AccountRequestStatus.CANCELLED,
  AccountRequestStatus.FAILED,
];

/**
 * Type for status transitions map
 */
export type StatusTransitionsMap = Record<
  AccountRequestStatus,
  AccountRequestStatus[]
>;

/**
 * Error factory function type for creating domain-specific transition errors
 */
export type StatusTransitionErrorFactory = (
  currentStatus: AccountRequestStatus,
  targetStatus: AccountRequestStatus,
) => Error;

/**
 * Check if a status is a final/terminal state
 *
 * @param status - The status to check
 * @returns true if the status is final
 */
export function isFinalStatus(status: AccountRequestStatus): boolean {
  return FINAL_STATUSES.includes(status);
}

/**
 * Get human-readable display name for a status
 *
 * @param status - The status to get display name for
 * @returns Human-readable status name
 */
export function getStatusDisplayName(status: AccountRequestStatus): string {
  return STATUS_DISPLAY_NAMES[status] ?? status;
}

/**
 * Check if a status transition is valid without throwing
 *
 * @param transitions - The transitions map for the domain
 * @param currentStatus - The current status of the request
 * @param targetStatus - The target status to check
 * @returns true if the transition is allowed
 */
export function canTransitionTo(
  transitions: StatusTransitionsMap,
  currentStatus: AccountRequestStatus,
  targetStatus: AccountRequestStatus,
): boolean {
  const allowedTransitions = transitions[currentStatus] ?? [];
  return allowedTransitions.includes(targetStatus);
}

/**
 * Validate that a status transition is allowed
 *
 * @param transitions - The transitions map for the domain
 * @param currentStatus - The current status of the request
 * @param targetStatus - The target status to transition to
 * @param errorFactory - Factory to create domain-specific error
 * @throws Domain-specific error if transition is invalid
 */
export function validateStatusTransition(
  transitions: StatusTransitionsMap,
  currentStatus: AccountRequestStatus,
  targetStatus: AccountRequestStatus,
  errorFactory: StatusTransitionErrorFactory,
): void {
  if (!canTransitionTo(transitions, currentStatus, targetStatus)) {
    throw errorFactory(currentStatus, targetStatus);
  }
}

/**
 * Get all valid next statuses for a given current status
 *
 * @param transitions - The transitions map for the domain
 * @param currentStatus - The current status
 * @returns Array of valid target statuses
 */
export function getValidNextStatuses(
  transitions: StatusTransitionsMap,
  currentStatus: AccountRequestStatus,
): AccountRequestStatus[] {
  return transitions[currentStatus] ?? [];
}
