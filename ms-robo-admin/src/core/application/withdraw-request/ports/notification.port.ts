import { AccountRequestEntity } from '@persistence/entities/account/account-request.entity';

/**
 * Notification details for withdraw request events
 */
export interface WithdrawRequestNotification {
  requestId: string;
  requestCode: string;
  requestType: string;
  requesterEmail?: string;
  requesterName?: string;
  approverEmail?: string;
  approverName?: string;
  amount?: string;
  currency?: string;
  status: string;
  rejectionReason?: string;
}

/**
 * Port for sending notifications related to withdraw requests
 */
export interface WithdrawNotificationPort {
  /**
   * Send notification when a new request is created
   */
  notifyRequestCreated(request: AccountRequestEntity): Promise<void>;

  /**
   * Send notification when a request is submitted for approval
   */
  notifyRequestSubmitted(request: AccountRequestEntity): Promise<void>;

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
   * Send notification when a request is completed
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
}
