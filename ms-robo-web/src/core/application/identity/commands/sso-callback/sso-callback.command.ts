export class SsoCallbackCommand {
  constructor(
    public readonly code: string,
    public readonly codeVerifier: string,
    public readonly redirectUri: string,
  ) {}
}
