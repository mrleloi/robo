import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import { TypeOrmModule } from '@nestjs/typeorm';

// Entities
import { AccountRequestEntity } from '@persistence/entities/account/account-request.entity';
import { PortfolioEntity } from '@persistence/entities/portfolio/portfolio.entity';

// Controllers
import { PortfolioRequestController } from '@presentation/http/portfolio-request/controllers';

// Command Handlers
import { CreatePortfolioRequestHandler } from '@core/application/portfolio-request/commands/create-portfolio-request/create-portfolio-request.handler';
import { CreateAdminPortfolioRequestHandler } from '@core/application/portfolio-request/commands/create-admin-portfolio-request/create-admin-portfolio-request.handler';
import { ConfirmPortfolioRequestHandler } from '@core/application/portfolio-request/commands/confirm-portfolio-request/confirm-portfolio-request.handler';
import { ApprovePortfolioRequestHandler } from '@core/application/portfolio-request/commands/approve-portfolio-request/approve-portfolio-request.handler';
import { RejectPortfolioRequestHandler } from '@core/application/portfolio-request/commands/reject-portfolio-request/reject-portfolio-request.handler';
import { CancelPortfolioRequestHandler } from '@core/application/portfolio-request/commands/cancel-portfolio-request/cancel-portfolio-request.handler';
import { ProcessPortfolioRequestHandler } from '@core/application/portfolio-request/commands/process-portfolio-request/process-portfolio-request.handler';
import { DeclineTrRequestHandler } from '@core/application/portfolio-request/commands/decline-tr-request/decline-tr-request.handler';

// Query Handlers
import { GetPortfolioRequestHandler } from '@core/application/portfolio-request/queries/get-portfolio-request/get-portfolio-request.handler';
import { GetPortfolioRequestsHandler } from '@core/application/portfolio-request/queries/get-portfolio-requests/get-portfolio-requests.handler';
import { GetPendingConfirmationsHandler } from '@core/application/portfolio-request/queries/get-pending-confirmations/get-pending-confirmations.handler';
import { GetPendingApprovalsHandler } from '@core/application/portfolio-request/queries/get-pending-approvals/get-pending-approvals.handler';

// Repositories
import { PortfolioRequestRelationalRepository } from '@persistence/repositories/portfolio-request/portfolio-request.repository';
import { PortfolioRelationalRepository } from '@persistence/repositories/portfolio-request/portfolio.repository';

// Adapters
import { PortfolioRequestNotificationAdapter } from '@infrastructure/external/notification/portfolio-request-notification.adapter';

// Injection tokens
import {
  PORTFOLIO_REQUEST_REPOSITORY,
  PORTFOLIO_REPOSITORY,
  PORTFOLIO_REQUEST_NOTIFICATION,
} from '@shared/constants/injection-tokens';

// All Command Handlers
const CommandHandlers = [
  CreatePortfolioRequestHandler,
  CreateAdminPortfolioRequestHandler,
  ConfirmPortfolioRequestHandler,
  ApprovePortfolioRequestHandler,
  RejectPortfolioRequestHandler,
  CancelPortfolioRequestHandler,
  ProcessPortfolioRequestHandler,
  DeclineTrRequestHandler,
];

// All Query Handlers
const QueryHandlers = [
  GetPortfolioRequestHandler,
  GetPortfolioRequestsHandler,
  GetPendingConfirmationsHandler,
  GetPendingApprovalsHandler,
];

@Module({
  imports: [
    CqrsModule,
    TypeOrmModule.forFeature([AccountRequestEntity, PortfolioEntity]),
  ],
  controllers: [PortfolioRequestController],
  providers: [
    // Repositories
    PortfolioRequestRelationalRepository,
    PortfolioRelationalRepository,

    // Adapters
    PortfolioRequestNotificationAdapter,

    // Port bindings
    {
      provide: PORTFOLIO_REQUEST_REPOSITORY,
      useExisting: PortfolioRequestRelationalRepository,
    },
    {
      provide: PORTFOLIO_REPOSITORY,
      useExisting: PortfolioRelationalRepository,
    },
    {
      provide: PORTFOLIO_REQUEST_NOTIFICATION,
      useExisting: PortfolioRequestNotificationAdapter,
    },

    // Handlers
    ...CommandHandlers,
    ...QueryHandlers,
  ],
  exports: [
    // Export port tokens for other modules
    PORTFOLIO_REQUEST_REPOSITORY,
    PORTFOLIO_REPOSITORY,
    PORTFOLIO_REQUEST_NOTIFICATION,
    ...CommandHandlers,
    ...QueryHandlers,
  ],
})
export class PortfolioRequestModule {}
