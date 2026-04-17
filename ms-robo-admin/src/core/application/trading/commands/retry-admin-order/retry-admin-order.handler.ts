import { Inject, Injectable } from '@nestjs/common';
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { RetryAdminOrderCommand } from './retry-admin-order.command';
import { RetryAdminOrderResult } from './retry-admin-order.result';
import { OrderStatus } from '@persistence/entities';
import { AccountMovementRepository } from '@persistence/repositories';
import {
  OrderNotFoundError,
  OrderCannotBeRetriedError,
} from '@core/domain/trading/errors';
import { FNZ_ORDER_PORT } from '@shared/constants/injection-tokens';
import type { FnzOrderPort } from '@core/application/trading/ports/fnz-order.port';

@Injectable()
@CommandHandler(RetryAdminOrderCommand)
export class RetryAdminOrderHandler
  implements ICommandHandler<RetryAdminOrderCommand, RetryAdminOrderResult>
{
  constructor(
    private readonly movementRepository: AccountMovementRepository,
    @Inject(FNZ_ORDER_PORT)
    private readonly fnzOrderPort: FnzOrderPort,
  ) {}

  async execute(
    command: RetryAdminOrderCommand,
  ): Promise<RetryAdminOrderResult> {
    // 1. Find the order
    const order = await this.movementRepository.findById(command.orderId);
    if (!order) {
      throw new OrderNotFoundError(command.orderId);
    }

    // 2. Validate it's REJECTED
    if (order.transStatus !== OrderStatus.REJECTED) {
      throw new OrderCannotBeRetriedError(order.transStatus);
    }

    const previousStatus = order.transStatus;

    // 3. Reset status to PENDING
    await this.movementRepository.updateStatus(
      order.id,
      OrderStatus.PENDING,
      command.retriedBy,
      command.retriedIp,
    );

    // 4. Resubmit to FNZ
    const fnzResponses = await this.fnzOrderPort.submitOrders([
      {
        orderId: order.id,
        transRefCode: order.transRefCode,
        accountId: order.accountId,
        instrumentId: order.instrumentId ?? '',
        side: (order.transCode?.toUpperCase() as 'BUY' | 'SELL') ?? 'BUY',
        quantity: order.quantity?.toString() ?? '0',
        price: order.fPrice?.toString() ?? '0',
        currency: order.fCurrency ?? 'SGD',
      },
    ]);

    const fnzResponse = fnzResponses[0];
    let currentStatus = OrderStatus.PENDING;
    let eTransCode: string | null = null;

    if (fnzResponse) {
      if (fnzResponse.status === 'ACCEPTED') {
        eTransCode = fnzResponse.externalRefCode;
        await this.movementRepository.update(order.id, {
          eTransCode,
          updatedBy: command.retriedBy,
          updatedIp: command.retriedIp,
        });
      } else {
        currentStatus = OrderStatus.REJECTED;
        await this.movementRepository.updateStatus(
          order.id,
          OrderStatus.REJECTED,
          command.retriedBy,
          command.retriedIp,
        );
      }
    }

    // Re-read to get the latest status
    const updated = await this.movementRepository.findById(order.id);
    currentStatus = updated?.transStatus ?? currentStatus;

    return new RetryAdminOrderResult(
      order.id,
      order.transRefCode,
      previousStatus,
      currentStatus,
      eTransCode,
      fnzResponse?.status === 'ACCEPTED'
        ? 'Order resubmitted successfully'
        : `Order retry failed: ${fnzResponse?.message ?? 'Unknown error'}`,
    );
  }
}
