import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_FILTER, APP_GUARD } from '@nestjs/core';
import { TypeOrmModule } from '@nestjs/typeorm';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { DataSource, DataSourceOptions } from 'typeorm';
import {
  appConfig,
  authConfig,
  fnzConfig,
  keycloakConfig,
  onboardingConfig,
  storageConfig,
  sus8Config,
} from '@infrastructure/config';
import { databaseConfig, TypeOrmConfigService } from '@persistence/config';
import { PersistenceModule } from '@persistence/persistence.module';
import { LoggerModule } from '@infrastructure/logger';
import { StorageModule } from '@infrastructure/external/storage';
import { JwtAuthGuard, AdminOnlyGuard } from '@presentation/http/shared/guards';
import { HealthModule } from '@presentation/modules/health.module';

// Clean Architecture CQRS Modules
import { IdentityModule } from '@presentation/modules/identity.module';
import { QuestionnaireModule } from '@presentation/modules/questionnaire.module';
import { WithdrawRequestModule } from '@presentation/modules/withdraw-request.module';
import { PortfolioRequestModule } from '@presentation/modules/portfolio-request.module';
import { PortfolioModule } from '@presentation/modules/portfolio.module';
import { AuthorizationModule } from '@presentation/modules/authorization.module';
import { AccountModule } from '@presentation/modules/account.module';
import { ClientModule } from '@presentation/modules/client.module';
import { TradingModule } from '@presentation/modules/trading.module';
import { FundingRequestModule } from '@presentation/modules/funding-request.module';
import { InstrumentModule } from '@presentation/modules/instrument.module';
import { PortfolioTemplateModule } from '@presentation/modules/portfolio-template.module';
import { FilesModule } from '@presentation/modules/files.module';
import { UserSyncModule } from '@presentation/modules/user-sync.module';
import { DomainExceptionFilter } from '@presentation/http/shared/filters/domain-exception.filter';

const infrastructureDatabaseModule = TypeOrmModule.forRootAsync({
  useClass: TypeOrmConfigService,
  dataSourceFactory: async (options: DataSourceOptions) => {
    return new DataSource(options).initialize();
  },
});

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      load: [
        databaseConfig,
        authConfig,
        appConfig,
        fnzConfig,
        keycloakConfig,
        onboardingConfig,
        storageConfig,
        sus8Config,
      ],
      envFilePath: ['.env'],
    }),
    LoggerModule,
    EventEmitterModule.forRoot(),
    infrastructureDatabaseModule,
    PersistenceModule,
    StorageModule,
    HealthModule,
    IdentityModule,
    QuestionnaireModule,
    WithdrawRequestModule,
    PortfolioRequestModule,
    PortfolioModule,
    AuthorizationModule,
    AccountModule,
    ClientModule,
    TradingModule,
    FundingRequestModule,
    InstrumentModule,
    PortfolioTemplateModule,
    FilesModule,
    UserSyncModule,
  ],
  providers: [
    // Guard order: JwtAuthGuard runs first, then AdminOnlyGuard
    {
      provide: APP_GUARD,
      useClass: JwtAuthGuard,
    },
    {
      provide: APP_GUARD,
      useClass: AdminOnlyGuard,
    },
    {
      provide: APP_FILTER,
      useClass: DomainExceptionFilter,
    },
  ],
})
export class AppModule {}
