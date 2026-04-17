import { Inject, Logger } from '@nestjs/common';
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { RetryFailedOrdersCommand } from './retry-failed-orders.command';
import { RetryFailedOrdersResult } from './retry-failed-orders.result';
import { OrderStatus } from '@persistence/entities';
import { AccountMovementRepository } from '@persistence/repositories';
import { FNZ_ORDER_PORT } from '@shared/constants/injection-tokens';
import type {
  FnzOrderPort,
  FnzOrderSubmission,
} from '@core/application/trading/ports/fnz-order.port';

@CommandHandler(RetryFailedOrdersCommand)
export class RetryFailedOrdersHandler
  implements ICommandHandler<RetryFailedOrdersCommand, RetryFailedOrdersResult>
{
  private readonly logger = new Logger(RetryFailedOrdersHandler.name);

  constructor(
    @Inject(FNZ_ORDER_PORT)
    private readonly fnzOrderPort: FnzOrderPort,
    private readonly movementRepository: AccountMovementRepository,
  ) {}

  async execute(
    command: RetryFailedOrdersCommand,
  ): Promise<RetryFailedOrdersResult> {
    const { accountId, fundingRequestId, retryBy, retryIp } = command;

    // Find REJECTED orders for this funding request
    const allMovements = await this.movementRepository.findByAccount(accountId);
    const rejectedOrders = allMovements.filter(
      (m) =>
        m.relDocNo === fundingRequestId &&
        m.transCode === 'BUY' &&
        m.transStatus === OrderStatus.REJECTED,
    );

    if (rejectedOrders.length === 0) {
      return new RetryFailedOrdersResult(
        0,
        0,
        0,
        'No rejected orders found for this funding request',
      );
    }

    this.logger.log(
      `Retrying ${rejectedOrders.length} rejected orders ` +
        `for funding request ${fundingRequestId}`,
    );

    // Reset status to PENDING
    for (const order of rejectedOrders) {
      await this.movementRepository.updateStatus(
        order.id,
        OrderStatus.PENDING,
        retryBy,
        retryIp,
      );
    }

    // Resubmit to FNZ
    const submissions: FnzOrderSubmission[] = rejectedOrders.map((order) => ({
      orderId: order.id,
      transRefCode: order.transRefCode,
      accountId: order.accountId,
      instrumentId: order.instrumentId ?? '',
      side: 'BUY' as const,
      quantity: order.quantity?.toString() ?? '0',
      price: order.fPrice?.toString() ?? '0',
      currency: order.fCurrency ?? 'SGD',
    }));

    const fnzResponses = await this.fnzOrderPort.submitOrders(submissions);

    let acceptedCount = 0;
    let rejectedCount = 0;

    for (const response of fnzResponses) {
      if (response.status === 'ACCEPTED') {
        await this.movementRepository.update(response.orderId, {
          eTransCode: response.externalRefCode,
        });
        acceptedCount++;
      } else {
        await this.movementRepository.updateStatus(
          response.orderId,
          OrderStatus.REJECTED,
          retryBy,
          retryIp,
        );
        rejectedCount++;
      }
    }

    this.logger.log(
      `Retry complete: ${acceptedCount} accepted, ` +
        `${rejectedCount} rejected`,
    );

    return new RetryFailedOrdersResult(
      rejectedOrders.length,
      acceptedCount,
      rejectedCount,
      `Retried ${rejectedOrders.length} orders: ${acceptedCount} accepted, ${rejectedCount} rejected`,
    );
  }
}
