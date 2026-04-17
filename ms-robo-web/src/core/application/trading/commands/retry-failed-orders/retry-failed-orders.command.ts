export class RetryFailedOrdersCommand {
  constructor(
    public readonly accountId: string,
    public readonly fundingRequestId: string,
    public readonly retryBy: string,
    public readonly retryIp?: string,
  ) {}
}
