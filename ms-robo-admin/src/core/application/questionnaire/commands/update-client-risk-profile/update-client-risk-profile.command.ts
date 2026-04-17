export class UpdateClientRiskProfileCommand {
  constructor(
    public readonly clientId: string,
    public readonly newRiskProfileType: string,
    public readonly reason: string,
    public readonly updatedBy: string,
  ) {}
}
