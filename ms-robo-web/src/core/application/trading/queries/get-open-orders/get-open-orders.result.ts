import { OrderStatus } from '@persistence/entities';

export interface OpenOrderItem {
  id: string;
  transRefCode: string;
  accountId: string;
  accountName: string;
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

export class GetOpenOrdersResult {
  constructor(public readonly orders: OpenOrderItem[]) {}
}
