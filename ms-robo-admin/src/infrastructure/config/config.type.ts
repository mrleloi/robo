import { AppConfig } from './app/app-config.type';
import { AuthConfig } from './auth/auth-config.type';
import { DatabaseConfig } from '@persistence/config/database-config.type';
import { FnzConfig } from './fnz/fnz-config.type';
import { HoldingsConfig } from './holdings/holdings-config.type';
import { KeycloakAdminConfig } from './keycloak/keycloak-config.type';
import { OnboardingConfig } from './onboarding/onboarding-config.type';
import { StorageConfig } from './storage/storage-config.type';
import { Sus8Config } from './sus8/sus8-config.type';

export type AllConfigType = {
  app: AppConfig;
  auth: AuthConfig;
  database: DatabaseConfig;
  fnz: FnzConfig;
  holdings: HoldingsConfig;
  keycloak: KeycloakAdminConfig;
  onboarding: OnboardingConfig;
  storage: StorageConfig;
  sus8: Sus8Config;
};
