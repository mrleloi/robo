import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import { LoggerModule } from '@infrastructure/logger/logger.module';
import { TrController } from '@presentation/http/tr/controllers';
import { CreateTrRiskProfileRequestHandler } from '@core/application/tr/commands/create-tr-risk-profile-request/create-tr-risk-profile-request.handler';
import { CreateTrStrategyChangeRequestHandler } from '@core/application/tr/commands/create-tr-strategy-change-request/create-tr-strategy-change-request.handler';
import { PortfolioRequestNotificationAdapter } from '@infrastructure/external/notification/portfolio-request-notification.adapter';
import { PORTFOLIO_REQUEST_NOTIFICATION } from '@shared/constants/injection-tokens';

@Module({
  imports: [CqrsModule, LoggerModule],
  controllers: [TrController],
  providers: [
    CreateTrRiskProfileRequestHandler,
    CreateTrStrategyChangeRequestHandler,
    PortfolioRequestNotificationAdapter,
    {
      provide: PORTFOLIO_REQUEST_NOTIFICATION,
      useExisting: PortfolioRequestNotificationAdapter,
    },
  ],
})
export class TrModule {}
