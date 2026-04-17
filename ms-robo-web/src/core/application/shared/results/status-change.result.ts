import { AccountRequestStatus } from '@persistence/entities/enums';

/**
 * Generic result for request status change operations (approve, reject, cancel)
 *
 * Used by funding and withdraw request handlers to standardize response format.
 *
 * @example
 * return new StatusChangeResult(
 *   request.id,
 *   previousStatus,
 *   AccountRequestStatus.APPROVED,
 *   'Request approved successfully',
 * );
 */
export class StatusChangeResult {
  constructor(
    /**
     * The request ID that was changed
     */
    public readonly id: string,
    /**
     * The previous status before the change
     */
    public readonly previousStatus: AccountRequestStatus,
    /**
     * The new/current status after the change
     */
    public readonly currentStatus: AccountRequestStatus,
    /**
     * Human-readable message describing the result
     */
    public readonly message: string,
  ) {}

  /**
   * Create an approved result
   */
  static approved(
    id: string,
    previousStatus: AccountRequestStatus,
    message: string = 'Request approved successfully',
  ): StatusChangeResult {
    return new StatusChangeResult(
      id,
      previousStatus,
      AccountRequestStatus.APPROVED,
      message,
    );
  }

  /**
   * Create a completed result (for requests that skip APPROVED)
   */
  static completed(
    id: string,
    previousStatus: AccountRequestStatus,
    message: string = 'Request completed successfully',
  ): StatusChangeResult {
    return new StatusChangeResult(
      id,
      previousStatus,
      AccountRequestStatus.COMPLETED,
      message,
    );
  }

  /**
   * Create a rejected result
   */
  static rejected(
    id: string,
    previousStatus: AccountRequestStatus,
    message: string = 'Request rejected',
  ): StatusChangeResult {
    return new StatusChangeResult(
      id,
      previousStatus,
      AccountRequestStatus.REJECTED,
      message,
    );
  }

  /**
   * Create a cancelled result
   */
  static cancelled(
    id: string,
    previousStatus: AccountRequestStatus,
    message: string = 'Request cancelled',
  ): StatusChangeResult {
    return new StatusChangeResult(
      id,
      previousStatus,
      AccountRequestStatus.CANCELLED,
      message,
    );
  }
}
