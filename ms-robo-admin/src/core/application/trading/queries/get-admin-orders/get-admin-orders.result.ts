export interface AdminOrderItem {
  id: string;
  accountId: string;
  instrumentId: string | null;
  transCode: string | null;
  transStatus: string;
  quantity: number;
  fPrice: number;
  fAmount: number;
  bCurrency: string | null;
  fCurrency: string | null;
  fbCurrRate: number;
  transRefCode: string;
  eTransCode: string | null;
  lastBizDate: Date;
  remarks: string | null;
  createdAt: Date;
}

export class GetAdminOrdersResult {
  constructor(
    public readonly items: AdminOrderItem[],
    public readonly total: number,
    public readonly page: number,
    public readonly limit: number,
    public readonly totalPages: number,
  ) {}
}
