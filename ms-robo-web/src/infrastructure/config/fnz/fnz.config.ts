import { registerAs } from '@nestjs/config';
import { IsBoolean, IsInt, IsOptional, IsString, Min } from 'class-validator';
import { FnzConfig } from './fnz-config.type';
import validateConfig from '@shared/utils/validate-config';

class EnvironmentVariablesValidator {
  @IsString()
  @IsOptional()
  FNZ_AUTH_URL: string;

  @IsString()
  @IsOptional()
  FNZ_RESOURCE_URL: string;

  @IsString()
  @IsOptional()
  FNZ_CLIENT_ID: string;

  @IsString()
  @IsOptional()
  FNZ_CLIENT_SECRET: string;

  @IsString()
  @IsOptional()
  FNZ_SCOPE: string;

  @IsInt()
  @Min(1000)
  @IsOptional()
  FNZ_TIMEOUT: number;

  @IsBoolean()
  @IsOptional()
  FNZ_USE_MOCK: boolean;

  @IsString()
  @IsOptional()
  FNZ_ORDER_STATUS_POLL_CRON: string;

  @IsBoolean()
  @IsOptional()
  FNZ_ORDER_STATUS_POLL_ENABLED: boolean;
}

export default registerAs<FnzConfig>('fnz', () => {
  validateConfig(process.env, EnvironmentVariablesValidator);

  return {
    authUrl:
      process.env.FNZ_AUTH_URL ??
      'https://api.sandbox.tapico.io/v1/oauth/token',
    resourceUrl:
      process.env.FNZ_RESOURCE_URL ?? 'https://api.sandbox.tapico.io',
    clientId: process.env.FNZ_CLIENT_ID ?? '',
    clientSecret: process.env.FNZ_CLIENT_SECRET ?? '',
    scope: process.env.FNZ_SCOPE ?? 'open-platform',
    timeout: parseInt(process.env.FNZ_TIMEOUT ?? '30000', 10),
    useMock: process.env.FNZ_USE_MOCK !== 'false',
    orderStatusPollCron:
      process.env.FNZ_ORDER_STATUS_POLL_CRON ?? '0 */5 * * * *',
    orderStatusPollEnabled:
      process.env.FNZ_ORDER_STATUS_POLL_ENABLED === 'true',
  };
});
