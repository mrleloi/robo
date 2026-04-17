import { Injectable, Logger } from '@nestjs/common';
import { HttpService } from '@nestjs/axios';
import { ConfigService } from '@nestjs/config';
import { firstValueFrom } from 'rxjs';
import type { AllConfigType } from '@infrastructure/config';
import type {
  OnboardingApiPort,
  RegisterUserPayload,
  RegisterUserResult,
} from '@core/application/user-sync/ports';

@Injectable()
export class OnboardingApiAdapter implements OnboardingApiPort {
  private readonly logger = new Logger(OnboardingApiAdapter.name);

  private cachedToken: string | null = null;
  private tokenExpiresAt = 0;

  private readonly baseUrl: string;
  private readonly clientId: string;
  private readonly clientSecret: string;
  private readonly tokenEndpoint: string;

  constructor(
    private readonly httpService: HttpService,
    configService: ConfigService<AllConfigType>,
  ) {
    this.baseUrl = configService.getOrThrow('onboarding.baseUrl', {
      infer: true,
    });
    this.clientId = configService.getOrThrow('onboarding.clientId', {
      infer: true,
    });
    this.clientSecret = configService.getOrThrow('onboarding.clientSecret', {
      infer: true,
    });
    this.tokenEndpoint = configService.getOrThrow('onboarding.tokenEndpoint', {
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

    this.logger.log('Onboarding API service token refreshed');
    return this.cachedToken!;
  }

  async registerUser(
    payload: RegisterUserPayload,
  ): Promise<RegisterUserResult> {
    const token = await this.getServiceToken();
    const url = `${this.baseUrl}/v1/register`;

    this.logger.debug(`registerUser request: loginId=${payload.loginId}`);

    const response = await firstValueFrom(
      this.httpService.post(url, payload, {
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        validateStatus: (status) =>
          status === 200 || status === 201 || status === 409,
      }),
    );

    const data = response.data;
    const requestId = data.request_id ?? data.requestId ?? 'unknown';

    this.logger.log(
      `Onboarding registerUser response: status=${response.status} request_id=${requestId} action=${data.action ?? 'unknown'}`,
    );

    if (response.status === 409) {
      return {
        status: 'failed',
        code: data.code,
        action: 'reject',
        requestId,
        rule: data.rule,
        reason: data.reason ?? 'Conflict',
      };
    }

    return {
      status: data.status ?? 'success',
      code: data.code,
      action: data.action ?? (response.status === 201 ? 'insert' : 'merge'),
      username: data.username,
      message: data.message,
      details: data.details,
      requestId,
    };
  }
}
