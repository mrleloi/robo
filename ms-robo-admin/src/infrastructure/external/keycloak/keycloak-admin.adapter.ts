import { Injectable, Logger } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { firstValueFrom } from 'rxjs';
import type { AllConfigType } from '@infrastructure/config';
import {
  KeycloakAdminPort,
  KeycloakCreateUserPayload,
} from '@core/application/user-sync/ports';

@Injectable()
export class KeycloakAdminAdapter extends KeycloakAdminPort {
  private readonly logger = new Logger(KeycloakAdminAdapter.name);

  private cachedToken: string | null = null;
  private tokenExpiresAt = 0;

  private readonly baseUrl: string;
  private readonly realm: string;
  private readonly clientId: string;
  private readonly clientSecret: string;
  private readonly tokenEndpoint: string;

  constructor(
    private readonly httpService: HttpService,
    configService: ConfigService<AllConfigType>,
  ) {
    super();
    this.baseUrl = configService.getOrThrow('keycloak.baseUrl', {
      infer: true,
    });
    this.realm = configService.getOrThrow('keycloak.realm', { infer: true });
    this.clientId = configService.getOrThrow('keycloak.clientId', {
      infer: true,
    });
    this.clientSecret = configService.getOrThrow('keycloak.clientSecret', {
      infer: true,
    });
    this.tokenEndpoint = configService.getOrThrow('keycloak.tokenEndpoint', {
      infer: true,
    });
  }

  async getServiceToken(): Promise<string> {
    if (this.cachedToken && Date.now() < this.tokenExpiresAt) {
      return this.cachedToken;
    }

    const body = new URLSearchParams({
      grant_type: 'client_credentials',
      client_id: this.clientId,
      client_secret: this.clientSecret,
    }).toString();

    const response = await firstValueFrom(
      this.httpService.post(this.tokenEndpoint, body, {
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      }),
    );

    this.cachedToken = response.data.access_token;
    this.tokenExpiresAt = Date.now() + (response.data.expires_in - 30) * 1000;

    this.logger.log('Keycloak admin service token refreshed');
    return this.cachedToken!;
  }

  /**
   * @deprecated Use OnboardingApiAdapter.registerUser() instead
   */
  async createUser(payload: KeycloakCreateUserPayload): Promise<string> {
    const token = await this.getServiceToken();
    const url = `${this.baseUrl}/admin/realms/${this.realm}/users`;

    const response = await firstValueFrom(
      this.httpService.post(url, payload, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        validateStatus: (status) => status === 201 || status === 409,
      }),
    );

    if (response.status === 409) {
      this.logger.warn(
        `User already exists on Keycloak: ${payload.email}. Looking up ID...`,
      );
      const existingId = await this.findUserByEmail(payload.email);
      if (existingId) return existingId;
      throw new Error(
        `Keycloak user conflict for ${payload.email} but lookup failed`,
      );
    }

    const locationHeader = response.headers['location'] as string;
    const keycloakUserId = locationHeader.split('/').pop()!;

    this.logger.log(
      `Created Keycloak user ${payload.email} with ID ${keycloakUserId}`,
    );
    return keycloakUserId;
  }

  async findUserByEmail(email: string): Promise<string | null> {
    const token = await this.getServiceToken();
    const url = `${this.baseUrl}/admin/realms/${this.realm}/users`;

    const response = await firstValueFrom(
      this.httpService.get(url, {
        headers: { Authorization: `Bearer ${token}` },
        params: { email, exact: true },
      }),
    );

    const users = response.data as Array<{ id: string }>;
    return users.length > 0 ? users[0].id : null;
  }
}
