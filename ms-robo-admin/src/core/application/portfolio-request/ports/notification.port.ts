import { AccountRequestEntity } from '@persistence/entities/account/account-request.entity';

/**
 * Port for sending notifications related to portfolio requests
 */
export interface PortfolioRequestNotificationPort {
  /**
   * Send notification when a new portfolio request is created (user-initiated)
   */
  notifyRequestCreated(request: AccountRequestEntity): Promise<void>;

  /**
   * Send notification when a portfolio request is submitted for approval
   */
  notifyRequestSubmitted(request: AccountRequestEntity): Promise<void>;

  /**
   * Send notification when an admin creates a portfolio change request for a user
   */
  notifyAdminRequestCreated(request: AccountRequestEntity): Promise<void>;

  /**
   * Send notification when a user confirms an admin-initiated request
   */
  notifyUserConfirmed(request: AccountRequestEntity): Promise<void>;

  /**
   * Send notification when a request is approved
   */
  notifyRequestApproved(request: AccountRequestEntity): Promise<void>;

  /**
   * Send notification when a request is rejected
   */
  notifyRequestRejected(
    request: AccountRequestEntity,
    reason: string,
  ): Promise<void>;

  /**
   * Send notification when a portfolio is successfully assigned/changed
   */
  notifyRequestCompleted(request: AccountRequestEntity): Promise<void>;

  /**
   * Send notification when a request is cancelled
   */
  notifyRequestCancelled(request: AccountRequestEntity): Promise<void>;

  /**
   * Send notification to approvers about pending request
   */
  notifyPendingApproval(
    request: AccountRequestEntity,
    approverIds: number[],
  ): Promise<void>;

  /**
   * Send notification to user about pending confirmation (admin-initiated)
   */
  notifyPendingUserConfirmation(request: AccountRequestEntity): Promise<void>;
}
