import { Injectable } from '@nestjs/common';
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { CancelOrderCommand } from './cancel-order.command';
import { CancelOrderResult } from './cancel-order.result';
import { OrderStatus } from '@persistence/entities';
import {
  AccountRepository,
  AccountMovementRepository,
} from '@persistence/repositories';
import { OrderValidationService } from '@core/domain/trading/services';
import {
  OrderNotFoundError,
  OrderCannotBeCancelledError,
  AccountAccessDeniedForOrderError,
} from '@core/domain/trading/errors';

@Injectable()
@CommandHandler(CancelOrderCommand)
export class CancelOrderHandler
  implements ICommandHandler<CancelOrderCommand, CancelOrderResult>
{
  constructor(
    private readonly accountRepository: AccountRepository,
    private readonly movementRepository: AccountMovementRepository,
    private readonly validationService: OrderValidationService,
  ) {}

  async execute(command: CancelOrderCommand): Promise<CancelOrderResult> {
    // 1. Find the order
    const order = await this.movementRepository.findById(command.orderId);
    if (!order) {
      throw new OrderNotFoundError(command.orderId);
    }

    // 2. Validate user has access to the account
    const hasAccess = await this.accountRepository.isOwnedByUser(
      order.accountId,
      command.userId,
    );
    if (!hasAccess) {
      throw new AccountAccessDeniedForOrderError(order.accountId);
    }

    // 3. Check if order can be cancelled
    if (!this.validationService.canCancelOrder(order.transStatus)) {
      throw new OrderCannotBeCancelledError(order.transStatus);
    }

    const previousStatus = order.transStatus;

    // 4. Update order status to CANCELLED
    const updatedOrder = await this.movementRepository.updateStatus(
      command.orderId,
      OrderStatus.CANCELLED,
      command.cancelledBy,
      command.cancelledIp,
    );

    return new CancelOrderResult(
      updatedOrder.id,
      updatedOrder.transRefCode,
      previousStatus,
      updatedOrder.transStatus,
      'Order cancelled successfully',
    );
  }
}
