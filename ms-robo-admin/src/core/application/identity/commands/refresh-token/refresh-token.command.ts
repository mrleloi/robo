export class RefreshTokenCommand {
  constructor(
    public readonly sessionId: string,
    public readonly hash: string,
  ) {}
}
