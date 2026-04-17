import { BaseOrderFields } from '../../shared/order-result.types';

export interface OpenOrderItem extends BaseOrderFields {
  accountName: string;
}

export class GetOpenOrdersResult {
  constructor(public readonly orders: OpenOrderItem[]) {}
}
