import { AccountRequestEntity } from '@persistence/entities/account/account-request.entity';

/**
 * Port for sending notifications related to funding requests
 */
export interface FundingNotificationPort {
  /**
   * Send notification when a new funding request is created
   */
  notifyRequestCreated(request: AccountRequestEntity): Promise<void>;

  /**
   * Send notification when a funding request is approved
   */
  notifyRequestApproved(request: AccountRequestEntity): Promise<void>;

  /**
   * Send notification when a funding request is rejected
   */
  notifyRequestRejected(
    request: AccountRequestEntity,
    reason: string,
  ): Promise<void>;

  /**
   * Send notification when a funding request is completed
   */
  notifyRequestCompleted(request: AccountRequestEntity): Promise<void>;
}
