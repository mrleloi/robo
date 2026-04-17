import Decimal from 'decimal.js';

export type OrderSide = 'buy' | 'sell';
export type OrderType = 'market' | 'limit';

/**
 * Command for placing a buy/sell order
 */
export class PlaceOrderCommand {
  constructor(
    public readonly accountId: string,
    public readonly userId: string,
    public readonly instrumentId: string,
    public readonly side: OrderSide,
    public readonly orderType: OrderType,
    public readonly quantity: number,
    public readonly limitPrice: Decimal | null,
    public readonly createdBy: string,
    public readonly createdIp?: string,
  ) {}
}
