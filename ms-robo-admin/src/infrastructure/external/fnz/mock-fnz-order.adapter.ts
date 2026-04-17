import { Injectable, Logger } from '@nestjs/common';
import { randomUUID } from 'crypto';
import type {
  FnzOrderPort,
  FnzOrderSubmission,
  FnzOrderResponse,
  FnzOrderStatusResult,
  FnzHolding,
  FnzCashBalance,
} from '@core/application/trading/ports/fnz-order.port';

@Injectable()
export class MockFnzOrderAdapter implements FnzOrderPort {
  private readonly logger = new Logger(MockFnzOrderAdapter.name);

  async submitOrders(
    orders: FnzOrderSubmission[],
  ): Promise<FnzOrderResponse[]> {
    this.logger.log(`[MOCK FNZ] Submitting ${orders.length} orders to FNZ...`);

    return orders.map((order) => {
      const externalRefCode = `FNZ-${randomUUID().substring(0, 12).toUpperCase()}`;
      this.logger.log(
        `[MOCK FNZ] Order ${order.orderId} (${order.side} ${order.quantity} of ${order.instrumentId}) → ${externalRefCode} ACCEPTED`,
      );
      return {
        orderId: order.orderId,
        externalRefCode,
        status: 'ACCEPTED' as const,
      };
    });
  }

  async getOrderStatuses(
    externalRefCodes: string[],
  ): Promise<FnzOrderStatusResult[]> {
    this.logger.log(
      `[MOCK FNZ] Checking status of ${externalRefCodes.length} orders`,
    );

    // Mock: all orders are immediately FILLED
    return externalRefCodes.map((refCode) => ({
      externalRefCode: refCode,
      status: 'FILLED' as const,
      filledQuantity: '100',
      filledPrice: '1.00',
      filledAmount: '100.00',
    }));
  }

  async getHoldings(
    accountHierarchyId: string,
    _reportingCurrency: string,
  ): Promise<FnzHolding[]> {
    this.logger.log(`[MOCK FNZ] Getting holdings for ${accountHierarchyId}`);
    return [];
  }

  async getCashBalances(
    accountHierarchyId: string,
    _currency?: string,
  ): Promise<FnzCashBalance[]> {
    this.logger.log(
      `[MOCK FNZ] Getting cash balances for ${accountHierarchyId}`,
    );
    return [];
  }
}
