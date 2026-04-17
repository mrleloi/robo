import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AccountRequestEntity } from '@persistence/entities/account/account-request.entity';

// Controller
import { FundingRequestController } from '@presentation/http/funding-request/controllers';

// Adapters
import {
  FundingRequestRepositoryAdapter,
  FundingEmailNotificationAdapter,
} from '@infrastructure/adapters/funding-request';

// Injection Tokens
import {
  FUNDING_REQUEST_REPOSITORY,
  FUNDING_NOTIFICATION_PORT,
} from '@shared/constants/injection-tokens';

// Command Handlers
import { CreateFundingRequestHandler } from '@core/application/funding-request/commands/create-funding-request/create-funding-request.handler';
import { ApproveFundingRequestHandler } from '@core/application/funding-request/commands/approve-funding-request/approve-funding-request.handler';
import { RejectFundingRequestHandler } from '@core/application/funding-request/commands/reject-funding-request/reject-funding-request.handler';

// Query Handlers
import { GetFundingRequestHandler } from '@core/application/funding-request/queries/get-funding-request/get-funding-request.handler';
import { GetFundingRequestsHandler } from '@core/application/funding-request/queries/get-funding-requests/get-funding-requests.handler';
import { GetPendingFundingApprovalsHandler } from '@core/application/funding-request/queries/get-pending-funding-approvals/get-pending-funding-approvals.handler';

// All Command Handlers
const CommandHandlers = [
  CreateFundingRequestHandler,
  ApproveFundingRequestHandler,
  RejectFundingRequestHandler,
];

// All Query Handlers
const QueryHandlers = [
  GetFundingRequestHandler,
  GetFundingRequestsHandler,
  GetPendingFundingApprovalsHandler,
];

@Module({
  imports: [CqrsModule, TypeOrmModule.forFeature([AccountRequestEntity])],
  controllers: [FundingRequestController],
  providers: [
    // Adapters
    FundingRequestRepositoryAdapter,
    FundingEmailNotificationAdapter,

    // Port bindings
    {
      provide: FUNDING_REQUEST_REPOSITORY,
      useExisting: FundingRequestRepositoryAdapter,
    },
    {
      provide: FUNDING_NOTIFICATION_PORT,
      useExisting: FundingEmailNotificationAdapter,
    },

    // Register all handlers
    ...CommandHandlers,
    ...QueryHandlers,
  ],
  exports: [FUNDING_REQUEST_REPOSITORY],
})
export class FundingRequestModule {}
