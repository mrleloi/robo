import { registerAs } from '@nestjs/config';
import { IsOptional, IsString } from 'class-validator';
import { OnboardingConfig } from './onboarding-config.type';
import validateConfig from '@shared/utils/validate-config';

class EnvironmentVariablesValidator {
  @IsString()
  @IsOptional()
  ONBOARDING_API_BASE_URL: string;

  @IsString()
  @IsOptional()
  ONBOARDING_API_CLIENT_ID: string;

  @IsString()
  @IsOptional()
  ONBOARDING_API_CLIENT_SECRET: string;

  @IsString()
  @IsOptional()
  ONBOARDING_API_TOKEN_ENDPOINT: string;
}

export default registerAs<OnboardingConfig>('onboarding', () => {
  validateConfig(process.env, EnvironmentVariablesValidator);

  return {
    baseUrl: process.env.ONBOARDING_API_BASE_URL ?? '',
    clientId: process.env.ONBOARDING_API_CLIENT_ID ?? '',
    clientSecret: process.env.ONBOARDING_API_CLIENT_SECRET ?? '',
    tokenEndpoint: process.env.ONBOARDING_API_TOKEN_ENDPOINT ?? '',
  };
});
