import { Injectable, Logger } from '@nestjs/common';
import { AccountRequestEntity } from '@persistence/entities/account/account-request.entity';
import { FundingNotificationPort } from '@core/application/funding-request/ports/notification.port';

/**
 * Email notification adapter for funding requests.
 * This is a placeholder implementation that logs notifications.
 * In production, this would integrate with an email service.
 */
@Injectable()
export class FundingEmailNotificationAdapter
  implements FundingNotificationPort
{
  private readonly logger = new Logger(FundingEmailNotificationAdapter.name);

  async notifyRequestCreated(request: AccountRequestEntity): Promise<void> {
    this.logger.warn(
      `Email notification not yet implemented — request created: ${request.id} for account ${request.accountId}`,
    );
  }

  async notifyRequestApproved(request: AccountRequestEntity): Promise<void> {
    this.logger.warn(
      `Email notification not yet implemented — request approved: ${request.id}`,
    );
  }

  async notifyRequestRejected(
    request: AccountRequestEntity,
    reason: string,
  ): Promise<void> {
    this.logger.warn(
      `Email notification not yet implemented — request rejected: ${request.id}, reason: ${reason}`,
    );
  }

  async notifyRequestCompleted(request: AccountRequestEntity): Promise<void> {
    this.logger.warn(
      `Email notification not yet implemented — request completed: ${request.id}`,
    );
  }
}
