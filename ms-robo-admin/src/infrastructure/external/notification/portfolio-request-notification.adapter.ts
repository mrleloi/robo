import { Injectable, Logger } from '@nestjs/common';
import { PortfolioRequestNotificationPort } from '@core/application/portfolio-request/ports';
import { AccountRequestEntity } from '@persistence/entities/account/account-request.entity';

/**
 * Notification adapter for portfolio requests.
 * Currently logs notifications - can be extended to send emails, push notifications, etc.
 */
@Injectable()
export class PortfolioRequestNotificationAdapter
  implements PortfolioRequestNotificationPort
{
  private readonly logger = new Logger(
    PortfolioRequestNotificationAdapter.name,
  );

  async notifyRequestCreated(request: AccountRequestEntity): Promise<void> {
    this.logger.log(
      `Portfolio request created: ${request.id} (${request.requestType})`,
    );
  }

  async notifyRequestSubmitted(request: AccountRequestEntity): Promise<void> {
    this.logger.log(`Portfolio request submitted for approval: ${request.id}`);
  }

  async notifyAdminRequestCreated(
    request: AccountRequestEntity,
  ): Promise<void> {
    this.logger.log(`Admin-initiated portfolio request created: ${request.id}`);
  }

  async notifyUserConfirmed(request: AccountRequestEntity): Promise<void> {
    this.logger.log(`User confirmed portfolio request: ${request.id}`);
  }

  async notifyRequestApproved(request: AccountRequestEntity): Promise<void> {
    this.logger.log(`Portfolio request approved: ${request.id}`);
  }

  async notifyRequestRejected(
    request: AccountRequestEntity,
    reason: string,
  ): Promise<void> {
    this.logger.log(
      `Portfolio request rejected: ${request.id}, reason: ${reason}`,
    );
  }

  async notifyRequestCompleted(request: AccountRequestEntity): Promise<void> {
    this.logger.log(`Portfolio request completed: ${request.id}`);
  }

  async notifyRequestCancelled(request: AccountRequestEntity): Promise<void> {
    this.logger.log(`Portfolio request cancelled: ${request.id}`);
  }

  async notifyPendingApproval(
    request: AccountRequestEntity,
    approverIds: number[],
  ): Promise<void> {
    this.logger.log(
      `Pending approval notification for ${request.id} to approvers: ${approverIds.join(', ')}`,
    );
  }

  async notifyPendingUserConfirmation(
    request: AccountRequestEntity,
  ): Promise<void> {
    this.logger.log(`Pending user confirmation notification for ${request.id}`);
  }
}
