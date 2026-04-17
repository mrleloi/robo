import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { ScheduleModule } from '@nestjs/schedule';
import { UserSyncService } from '@core/application/user-sync/services/user-sync.service';
import { Sus8DataAdapter } from '@infrastructure/external/sus8/sus8-data.adapter';
import { KeycloakAdminAdapter } from '@infrastructure/external/keycloak/keycloak-admin.adapter';
import { OnboardingApiAdapter } from '@infrastructure/external/onboarding/onboarding-api.adapter';
import {
  SUS8_DATA_PORT,
  KEYCLOAK_ADMIN_PORT,
  ONBOARDING_API_PORT,
} from '@shared/constants/injection-tokens';

@Module({
  imports: [ScheduleModule.forRoot(), HttpModule],
  providers: [
    UserSyncService,
    Sus8DataAdapter,
    KeycloakAdminAdapter,
    OnboardingApiAdapter,
    { provide: SUS8_DATA_PORT, useExisting: Sus8DataAdapter },
    { provide: KEYCLOAK_ADMIN_PORT, useExisting: KeycloakAdminAdapter },
    { provide: ONBOARDING_API_PORT, useExisting: OnboardingApiAdapter },
  ],
})
export class UserSyncModule {}
