import { AppConfig } from './app/app-config.type';
import { AuthConfig } from './auth/auth-config.type';
import { DatabaseConfig } from '@persistence/config/database-config.type';
import { FnzConfig } from './fnz/fnz-config.type';
import { HoldingsConfig } from './holdings/holdings-config.type';
import { KeycloakOidcConfig } from './keycloak/keycloak-oidc-config.type';
import { StorageConfig } from './storage/storage-config.type';

export type AllConfigType = {
  app: AppConfig;
  auth: AuthConfig;
  database: DatabaseConfig;
  fnz: FnzConfig;
  holdings: HoldingsConfig;
  keycloakOidc: KeycloakOidcConfig;
  storage: StorageConfig;
};
