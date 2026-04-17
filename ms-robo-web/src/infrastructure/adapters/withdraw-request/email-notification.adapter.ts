import { Injectable, Logger } from '@nestjs/common';
import { AccountRequestEntity } from '@persistence/entities/account/account-request.entity';
import { WithdrawNotificationPort } from '@core/application/withdraw-request/ports/notification.port';

/**
 * Email notification adapter for withdraw requests.
 * This is a placeholder implementation that logs notifications.
 * In production, this would integrate with an email service like SendGrid, SES, etc.
 *
 * Implementation notes:
 * - Need to implement actual email sending (e.g. via mailerService.sendMail)
 * - Need to notify approvers when requests are submitted
 * - Need to notify requester on approval, rejection (with reason), completion, and cancellation
 * - Need to notify all approvers when approval is pending
 */
@Injectable()
export class EmailNotificationAdapter implements WithdrawNotificationPort {
  private readonly logger = new Logger(EmailNotificationAdapter.name);

  async notifyRequestCreated(request: AccountRequestEntity): Promise<void> {
    this.logger.log(
      `[NOTIFICATION] Request created: ${request.id} for account ${request.accountId}`,
    );
  }

  async notifyRequestSubmitted(request: AccountRequestEntity): Promise<void> {
    this.logger.log(
      `[NOTIFICATION] Request submitted for approval: ${request.id}`,
    );
  }

  async notifyRequestApproved(request: AccountRequestEntity): Promise<void> {
    this.logger.log(`[NOTIFICATION] Request approved: ${request.id}`);
  }

  async notifyRequestRejected(
    request: AccountRequestEntity,
    reason: string,
  ): Promise<void> {
    this.logger.log(
      `[NOTIFICATION] Request rejected: ${request.id}, reason: ${reason}`,
    );
  }

  async notifyRequestCompleted(request: AccountRequestEntity): Promise<void> {
    this.logger.log(`[NOTIFICATION] Request completed: ${request.id}`);
  }

  async notifyRequestCancelled(request: AccountRequestEntity): Promise<void> {
    this.logger.log(`[NOTIFICATION] Request cancelled: ${request.id}`);
  }

  async notifyPendingApproval(
    request: AccountRequestEntity,
    approverIds: number[],
  ): Promise<void> {
    this.logger.log(
      `[NOTIFICATION] Pending approval: ${request.id}, approvers: ${approverIds.join(', ')}`,
    );
  }
}
