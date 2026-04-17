import { Injectable, Logger } from '@nestjs/common';
import { AccountRequestEntity } from '@persistence/entities/account/account-request.entity';
import { WithdrawNotificationPort } from '@core/application/withdraw-request/ports/notification.port';

/**
 * Email notification adapter for withdraw requests.
 * This is a placeholder implementation that logs notifications.
 * In production, this would integrate with an email service like SendGrid, SES, etc.
 */
@Injectable()
export class EmailNotificationAdapter implements WithdrawNotificationPort {
  private readonly logger = new Logger(EmailNotificationAdapter.name);

  async notifyRequestCreated(request: AccountRequestEntity): Promise<void> {
    this.logger.warn(
      `Email notification not yet implemented — request created: ${request.id} for account ${request.accountId}`,
    );
  }

  async notifyRequestSubmitted(request: AccountRequestEntity): Promise<void> {
    this.logger.warn(
      `Email notification not yet implemented — request submitted for approval: ${request.id}`,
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

  async notifyRequestCancelled(request: AccountRequestEntity): Promise<void> {
    this.logger.warn(
      `Email notification not yet implemented — request cancelled: ${request.id}`,
    );
  }

  async notifyPendingApproval(
    request: AccountRequestEntity,
    approverIds: number[],
  ): Promise<void> {
    this.logger.warn(
      `Email notification not yet implemented — pending approval: ${request.id}, approvers: ${approverIds.join(', ')}`,
    );
  }
}
