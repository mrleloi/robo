export class RetryFailedOrdersResult {
  constructor(
    public readonly retriedCount: number,
    public readonly acceptedCount: number,
    public readonly rejectedCount: number,
    public readonly message: string,
  ) {}
}
