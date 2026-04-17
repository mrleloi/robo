export class GetClientRiskProfileQuery {
  constructor(
    public readonly clientId: string,
    public readonly accountId?: string,
  ) {}
}
