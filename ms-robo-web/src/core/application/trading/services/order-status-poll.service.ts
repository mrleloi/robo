import { Inject, Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { CommandBus } from '@nestjs/cqrs';
import { ConfigService } from '@nestjs/config';
import Decimal from 'decimal.js';
import { OrderStatus, AccountMovementEntity } from '@persistence/entities';
import { AccountMovementRepository } from '@persistence/repositories';
import { FNZ_ORDER_PORT } from '@shared/constants/injection-tokens';
import type {
  FnzOrderPort,
  FnzOrderStatusResult,
} from '@core/application/trading/ports/fnz-order.port';
import { ExecuteOrderCommand } from '../commands/execute-order/execute-order.command';
import type { AllConfigType } from '@infrastructure/config';

@Injectable()
export class OrderStatusPollService {
  private readonly logger = new Logger(OrderStatusPollService.name);
  private isPolling = false;

  constructor(
    @Inject(FNZ_ORDER_PORT)
    private readonly fnzOrderPort: FnzOrderPort,
    private readonly movementRepository: AccountMovementRepository,
    private readonly commandBus: CommandBus,
    private readonly configService: ConfigService<AllConfigType>,
  ) {}

  @Cron(CronExpression.EVERY_5_MINUTES, { name: 'fnz-order-status-poll' })
  async pollOrderStatuses(): Promise<void> {
    const enabled = this.configService.get('fnz.orderStatusPollEnabled', {
      infer: true,
    });
    if (!enabled || this.isPolling) return;

    this.isPolling = true;
    this.logger.log('Starting FNZ order status polling...');

    try {
      // Find all PENDING and PARTIAL_FILL orders that have been submitted to FNZ
      const pollableOrders = await this.movementRepository.findByStatus([
        OrderStatus.PENDING,
        OrderStatus.PARTIAL_FILL,
      ]);
      const submittedOrders = pollableOrders.filter(
        (o) => o.eTransCode != null && o.eTransCode.length > 0,
      );

      if (submittedOrders.length === 0) {
        this.logger.debug('No pollable FNZ orders found');
        return;
      }

      this.logger.log(
        `Polling ${submittedOrders.length} pending/partial FNZ orders`,
      );

      // Query FNZ for statuses
      const refCodes = submittedOrders.map((o) => o.eTransCode!);
      const statuses = await this.fnzOrderPort.getOrderStatuses(refCodes);

      // Process results
      const statusMap = new Map(statuses.map((s) => [s.externalRefCode, s]));

      for (const order of submittedOrders) {
        const status = statusMap.get(order.eTransCode!);
        if (!status) continue;

        if (status.status === 'FILLED') {
          await this.handleFilledOrder(order, status);
        } else if (status.status === 'PARTIAL_FILL') {
          await this.handlePartialFill(order, status);
        } else if (
          status.status === 'REJECTED' ||
          status.status === 'CANCELLED'
        ) {
          await this.handleRejectedOrder(order, status);
        }
        // PENDING = no change, keep polling
      }
    } catch (error) {
      this.logger.error('Order status polling failed', error?.message);
    } finally {
      this.isPolling = false;
    }
  }

  private async handleFilledOrder(
    order: AccountMovementEntity,
    status: FnzOrderStatusResult,
  ): Promise<void> {
    this.logger.log(`Order ${order.id} FILLED by FNZ`);
    try {
      await this.commandBus.execute(
        new ExecuteOrderCommand(
          order.id,
          'SYSTEM',
          undefined,
          status.filledPrice ? new Decimal(status.filledPrice) : undefined,
          status.filledQuantity
            ? parseInt(status.filledQuantity, 10)
            : undefined,
        ),
      );
    } catch (error) {
      this.logger.error(
        `Failed to execute filled order ${order.id}`,
        error?.message,
      );
    }
  }

  private async handlePartialFill(
    order: AccountMovementEntity,
    status: FnzOrderStatusResult,
  ): Promise<void> {
    this.logger.log(`Order ${order.id} partially filled by FNZ`);
    try {
      await this.commandBus.execute(
        new ExecuteOrderCommand(
          order.id,
          'SYSTEM',
          undefined,
          status.filledPrice ? new Decimal(status.filledPrice) : undefined,
          status.filledQuantity
            ? parseInt(status.filledQuantity, 10)
            : undefined,
        ),
      );
    } catch (error) {
      this.logger.error(
        `Failed to handle partial fill for order ${order.id}`,
        error?.message,
      );
    }
  }

  private async handleRejectedOrder(
    order: AccountMovementEntity,
    status: FnzOrderStatusResult,
  ): Promise<void> {
    this.logger.log(
      `Order ${order.id} ${status.status} by FNZ: ${status.message}`,
    );
    await this.movementRepository.updateStatus(
      order.id,
      OrderStatus.REJECTED,
      'SYSTEM',
    );
  }
}
