export class SsoLogoutCommand {
  constructor(
    public readonly sessionId: string,
    public readonly idTokenHint?: string,
  ) {}
}
