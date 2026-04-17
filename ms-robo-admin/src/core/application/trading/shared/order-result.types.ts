import { OrderStatus } from '@persistence/entities';

/**
 * Base order fields shared across all order result types.
 */
export interface BaseOrderFields {
  id: string;
  transRefCode: string;
  accountId: string;
  instrumentId: string;
  instrumentName: string;
  instrumentSymbol: string;
  side: string;
  orderType: string;
  quantity: number;
  price: number;
  amount: number;
  currency: string;
  status: OrderStatus;
  orderDate: Date;
  settlementDate: Date;
}
