import { registerAs } from '@nestjs/config';
import { IsString } from 'class-validator';
import { KeycloakOidcConfig } from './keycloak-oidc-config.type';
import validateConfig from '@shared/utils/validate-config';

class EnvironmentVariablesValidator {
  @IsString()
  KEYCLOAK_OIDC_BASE_URL: string;

  @IsString()
  KEYCLOAK_OIDC_REALM: string;

  @IsString()
  KEYCLOAK_OIDC_CLIENT_ID: string;

  @IsString()
  KEYCLOAK_OIDC_CLIENT_SECRET: string;

  @IsString()
  KEYCLOAK_OIDC_REDIRECT_URI: string;
}

export default registerAs<KeycloakOidcConfig>('keycloakOidc', () => {
  validateConfig(process.env, EnvironmentVariablesValidator);

  return {
    baseUrl: process.env.KEYCLOAK_OIDC_BASE_URL!,
    realm: process.env.KEYCLOAK_OIDC_REALM!,
    clientId: process.env.KEYCLOAK_OIDC_CLIENT_ID!,
    clientSecret: process.env.KEYCLOAK_OIDC_CLIENT_SECRET!,
    redirectUri: process.env.KEYCLOAK_OIDC_REDIRECT_URI!,
  };
});
