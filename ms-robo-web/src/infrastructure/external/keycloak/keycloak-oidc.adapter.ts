import {
  BadGatewayException,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { firstValueFrom } from 'rxjs';
import type { AllConfigType } from '@infrastructure/config';
import type {
  KeycloakOidcPort,
  KeycloakTokenResult,
  KeycloakIdTokenClaims,
} from '@core/application/identity/ports/keycloak-oidc.port';

@Injectable()
export class KeycloakOidcAdapter implements KeycloakOidcPort {
  private readonly logger = new Logger(KeycloakOidcAdapter.name);
  private readonly baseUrl: string;
  private readonly realm: string;
  private readonly clientId: string;
  private readonly clientSecret: string;

  constructor(
    private readonly httpService: HttpService,
    private readonly configService: ConfigService<AllConfigType>,
  ) {
    const config = this.configService.get('keycloakOidc', { infer: true })!;
    this.baseUrl = config.baseUrl;
    this.realm = config.realm;
    this.clientId = config.clientId;
    this.clientSecret = config.clientSecret;
  }

  async exchangeCode(
    code: string,
    codeVerifier: string,
    redirectUri: string,
  ): Promise<KeycloakTokenResult> {
    const tokenUrl = `${this.baseUrl}/realms/${this.realm}/protocol/openid-connect/token`;

    const body = new URLSearchParams({
      grant_type: 'authorization_code',
      code,
      client_id: this.clientId,
      client_secret: this.clientSecret,
      redirect_uri: redirectUri,
      code_verifier: codeVerifier,
    });

    try {
      const { data } = await firstValueFrom(
        this.httpService.post(tokenUrl, body.toString(), {
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        }),
      );

      return {
        accessToken: data.access_token,
        idToken: data.id_token,
        refreshToken: data.refresh_token,
      };
    } catch (error: any) {
      const status = error?.response?.status;

      if (status === 400 || status === 401) {
        this.logger.warn(
          `Keycloak token exchange failed with status ${status}`,
        );
        throw new UnauthorizedException('Invalid authorization code');
      }

      this.logger.error('Keycloak token exchange error', error?.message);
      throw new BadGatewayException('Keycloak token exchange failed');
    }
  }

  async verifyIdToken(idToken: string): Promise<KeycloakIdTokenClaims> {
    try {
      const parts = idToken.split('.');
      if (parts.length !== 3) {
        throw new Error('Invalid JWT structure');
      }

      const payload = JSON.parse(
        Buffer.from(parts[1], 'base64url').toString('utf-8'),
      );

      if (!payload.sub) {
        throw new Error('Missing sub claim');
      }

      return {
        sub: payload.sub,
        email: payload.email,
        preferredUsername: payload.preferred_username,
      };
    } catch (error: any) {
      this.logger.warn(`ID token verification failed: ${error?.message}`);
      throw new UnauthorizedException('Invalid ID token');
    }
  }

  async logout(idTokenHint: string): Promise<string> {
    const logoutUrl = new URL(
      `${this.baseUrl}/realms/${this.realm}/protocol/openid-connect/logout`,
    );
    logoutUrl.searchParams.set('id_token_hint', idTokenHint);

    return logoutUrl.toString();
  }
}
