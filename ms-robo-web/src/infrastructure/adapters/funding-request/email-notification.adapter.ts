import { Injectable, Logger } from '@nestjs/common';
import { AccountRequestEntity } from '@persistence/entities/account/account-request.entity';
import { FundingNotificationPort } from '@core/application/funding-request/ports/notification.port';

/**
 * Email notification adapter for funding requests.
 * This is a placeholder implementation that logs notifications.
 * In production, this would integrate with an email service.
 *
 * Implementation notes:
 * - Need to implement actual email sending for request creation
 * - Need to notify client that funding request is pending approval
 * - Need to notify admins about new funding requests to review
 * - Need to notify client when funding is approved and processed
 * - Need to notify client with rejection reason
 * - Need to notify client when funds have been credited
 */
@Injectable()
export class FundingEmailNotificationAdapter
  implements FundingNotificationPort
{
  private readonly logger = new Logger(FundingEmailNotificationAdapter.name);

  async notifyRequestCreated(request: AccountRequestEntity): Promise<void> {
    this.logger.log(
      `[FUNDING NOTIFICATION] Request created: ${request.id} for account ${request.accountId}`,
    );
  }

  async notifyRequestApproved(request: AccountRequestEntity): Promise<void> {
    this.logger.log(`[FUNDING NOTIFICATION] Request approved: ${request.id}`);
  }

  async notifyRequestRejected(
    request: AccountRequestEntity,
    reason: string,
  ): Promise<void> {
    this.logger.log(
      `[FUNDING NOTIFICATION] Request rejected: ${request.id}, reason: ${reason}`,
    );
  }

  async notifyRequestCompleted(request: AccountRequestEntity): Promise<void> {
    this.logger.log(`[FUNDING NOTIFICATION] Request completed: ${request.id}`);
  }
}
