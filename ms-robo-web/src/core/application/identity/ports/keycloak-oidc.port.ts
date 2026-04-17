export interface KeycloakTokenResult {
  accessToken: string;
  idToken: string;
  refreshToken: string;
}

export interface KeycloakIdTokenClaims {
  sub: string;
  email?: string;
  preferredUsername?: string;
}

export interface KeycloakOidcPort {
  exchangeCode(
    code: string,
    codeVerifier: string,
    redirectUri: string,
  ): Promise<KeycloakTokenResult>;
  verifyIdToken(idToken: string): Promise<KeycloakIdTokenClaims>;
  logout(idTokenHint: string): Promise<string>;
}
