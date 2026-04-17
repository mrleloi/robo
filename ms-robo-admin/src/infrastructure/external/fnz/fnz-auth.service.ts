import { Injectable, Logger } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { firstValueFrom } from 'rxjs';
import type { AllConfigType } from '@infrastructure/config';

interface TokenResponse {
  access_token: string;
  token_type: string;
  expires_in: number;
}

@Injectable()
export class FnzAuthService {
  private readonly logger = new Logger(FnzAuthService.name);
  private cachedToken: string | null = null;
  private tokenExpiresAt: number = 0;

  constructor(
    private readonly httpService: HttpService,
    private readonly configService: ConfigService<AllConfigType>,
  ) {}

  async getAccessToken(): Promise<string> {
    if (this.cachedToken && Date.now() < this.tokenExpiresAt) {
      return this.cachedToken;
    }

    const authUrl = this.configService.get('fnz.authUrl', { infer: true })!;
    const clientId = this.configService.get('fnz.clientId', { infer: true })!;
    const clientSecret = this.configService.get('fnz.clientSecret', {
      infer: true,
    })!;
    const resourceUrl = this.configService.get('fnz.resourceUrl', {
      infer: true,
    })!;
    const scope = this.configService.get('fnz.scope', { infer: true })!;

    const params = new URLSearchParams({
      client_id: clientId,
      client_secret: clientSecret,
      grant_type: 'client_credentials',
      resource: resourceUrl,
      scope,
    });

    try {
      const { data } = await firstValueFrom(
        this.httpService.post<TokenResponse>(authUrl, params.toString(), {
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        }),
      );

      this.cachedToken = data.access_token;
      // Expire 60s early to avoid edge-case failures
      this.tokenExpiresAt = Date.now() + (data.expires_in - 60) * 1000;

      this.logger.log('FNZ access token obtained successfully');
      return this.cachedToken;
    } catch (error) {
      this.logger.error('Failed to obtain FNZ access token', error?.message);
      throw error;
    }
  }

  invalidateToken(): void {
    this.cachedToken = null;
    this.tokenExpiresAt = 0;
  }
}
