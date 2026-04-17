export interface GeneratedOrder {
  movementId: string;
  instrumentId: string;
  quantity: string;
  price: string;
  amount: string;
  externalRefCode?: string;
}

export class GenerateAllocationOrdersResult {
  constructor(
    public readonly ordersGenerated: number,
    public readonly orders: GeneratedOrder[],
    public readonly portfolioId: string,
    public readonly message: string,
  ) {}

  static empty(
    portfolioId: string,
    message: string,
  ): GenerateAllocationOrdersResult {
    return new GenerateAllocationOrdersResult(0, [], portfolioId, message);
  }
}
