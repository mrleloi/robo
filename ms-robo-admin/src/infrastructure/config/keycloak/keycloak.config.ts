import { registerAs } from '@nestjs/config';
import { IsOptional, IsString } from 'class-validator';
import { KeycloakAdminConfig } from './keycloak-config.type';
import validateConfig from '@shared/utils/validate-config';

class EnvironmentVariablesValidator {
  @IsString()
  @IsOptional()
  KEYCLOAK_ADMIN_BASE_URL: string;

  @IsString()
  @IsOptional()
  KEYCLOAK_ADMIN_REALM: string;

  @IsString()
  @IsOptional()
  KEYCLOAK_ADMIN_CLIENT_ID: string;

  @IsString()
  @IsOptional()
  KEYCLOAK_ADMIN_CLIENT_SECRET: string;

  @IsString()
  @IsOptional()
  KEYCLOAK_ADMIN_TOKEN_ENDPOINT: string;
}

export default registerAs<KeycloakAdminConfig>('keycloak', () => {
  validateConfig(process.env, EnvironmentVariablesValidator);

  return {
    baseUrl: process.env.KEYCLOAK_ADMIN_BASE_URL ?? '',
    realm: process.env.KEYCLOAK_ADMIN_REALM ?? '',
    clientId: process.env.KEYCLOAK_ADMIN_CLIENT_ID ?? '',
    clientSecret: process.env.KEYCLOAK_ADMIN_CLIENT_SECRET ?? '',
    tokenEndpoint: process.env.KEYCLOAK_ADMIN_TOKEN_ENDPOINT ?? '',
  };
});
