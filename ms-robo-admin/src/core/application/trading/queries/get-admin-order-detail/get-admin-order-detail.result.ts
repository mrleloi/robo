import { OrderStatus } from '@persistence/entities';

export class GetAdminOrderDetailResult {
  constructor(
    public readonly id: string,
    public readonly transRefCode: string,
    public readonly accountId: string,
    public readonly accountName: string,
    public readonly instrumentId: string,
    public readonly instrumentName: string,
    public readonly instrumentSymbol: string,
    public readonly side: string,
    public readonly orderType: string,
    public readonly quantity: number,
    public readonly price: number,
    public readonly amount: number,
    public readonly fCurrency: string | null,
    public readonly bCurrency: string | null,
    public readonly fbCurrRate: number,
    public readonly eTransCode: string | null,
    public readonly status: OrderStatus,
    public readonly orderDate: Date,
    public readonly settlementDate: Date,
    public readonly description: string,
    public readonly remarks: string | null,
    public readonly createdAt: Date,
    public readonly updatedAt: Date,
  ) {}
}
