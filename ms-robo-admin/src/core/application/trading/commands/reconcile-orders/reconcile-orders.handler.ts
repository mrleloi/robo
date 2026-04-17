import { Inject, Injectable, Logger } from '@nestjs/common';
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { ReconcileOrdersCommand } from './reconcile-orders.command';
import {
  ReconcileOrdersResult,
  ReconciledOrderSummary,
} from './reconcile-orders.result';
import { OrderStatus } from '@persistence/entities';
import { AccountMovementRepository } from '@persistence/repositories';
import { FNZ_ORDER_PORT } from '@shared/constants/injection-tokens';
import type { FnzOrderPort } from '@core/application/trading/ports/fnz-order.port';

@Injectable()
@CommandHandler(ReconcileOrdersCommand)
export class ReconcileOrdersHandler
  implements ICommandHandler<ReconcileOrdersCommand, ReconcileOrdersResult>
{
  private readonly logger = new Logger(ReconcileOrdersHandler.name);

  constructor(
    private readonly movementRepository: AccountMovementRepository,
    @Inject(FNZ_ORDER_PORT)
    private readonly fnzOrderPort: FnzOrderPort,
  ) {}

  async execute(
    command: ReconcileOrdersCommand,
  ): Promise<ReconcileOrdersResult> {
    // 1. Find all PENDING and PARTIAL_FILL orders that have an eTransCode
    const pendingResult =
      await this.movementRepository.findByAccountWithFilters(
        {
          transStatus: [OrderStatus.PENDING, OrderStatus.PARTIAL_FILL],
        },
        { page: 1, limit: 1000 },
      );

    const ordersWithETransCode = pendingResult.data.filter((o) => o.eTransCode);

    if (ordersWithETransCode.length === 0) {
      return new ReconcileOrdersResult(
        0,
        0,
        0,
        0,
        0,
        [],
        'No pending orders with external reference codes found',
      );
    }

    // 2. Query FNZ for their statuses
    const externalRefCodes = ordersWithETransCode.map((o) => o.eTransCode!);

    this.logger.log(`Reconciling ${externalRefCodes.length} orders with FNZ`);

    const fnzStatuses =
      await this.fnzOrderPort.getOrderStatuses(externalRefCodes);

    // Build a map of eTransCode -> FNZ status
    const statusMap = new Map(fnzStatuses.map((s) => [s.externalRefCode, s]));

    // 3. Process each order
    const updatedOrders: ReconciledOrderSummary[] = [];
    let filledCount = 0;
    let rejectedCount = 0;
    let unchangedCount = 0;

    for (const order of ordersWithETransCode) {
      const fnzStatus = statusMap.get(order.eTransCode!);
      if (!fnzStatus) {
        unchangedCount++;
        continue;
      }

      let newStatus: OrderStatus | null = null;

      if (fnzStatus.status === 'FILLED') {
        newStatus = OrderStatus.FILLED;
        filledCount++;
      } else if (
        fnzStatus.status === 'REJECTED' ||
        fnzStatus.status === 'CANCELLED'
      ) {
        newStatus = OrderStatus.REJECTED;
        rejectedCount++;
      } else {
        unchangedCount++;
        continue;
      }

      const previousStatus = order.transStatus;
      await this.movementRepository.updateStatus(
        order.id,
        newStatus,
        command.reconciledBy,
        command.reconciledIp,
      );

      updatedOrders.push({
        orderId: order.id,
        transRefCode: order.transRefCode,
        previousStatus,
        newStatus,
      });
    }

    const totalUpdated = filledCount + rejectedCount;

    this.logger.log(
      `Reconciliation complete: ${totalUpdated} updated ` +
        `(${filledCount} filled, ${rejectedCount} rejected, ${unchangedCount} unchanged)`,
    );

    return new ReconcileOrdersResult(
      ordersWithETransCode.length,
      totalUpdated,
      filledCount,
      rejectedCount,
      unchangedCount,
      updatedOrders,
      `Reconciliation complete: ${totalUpdated} orders updated`,
    );
  }
}
