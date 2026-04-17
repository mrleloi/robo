import { OrderStatus } from '@persistence/entities';

export interface OrderItem {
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
  createdAt: Date;
}

export class GetMyOrdersResult {
  constructor(
    public readonly items: OrderItem[],
    public readonly total: number,
    public readonly page: number,
    public readonly limit: number,
    public readonly totalPages: number,
  ) {}
}
