export class GetValuationHistoryQuery {
  constructor(
    public readonly accountId: string,
    public readonly userId: string,
    public readonly months: number = 12,
  ) {}
}
