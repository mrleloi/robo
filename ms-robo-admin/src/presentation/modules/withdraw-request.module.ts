import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AccountRequestEntity } from '@persistence/entities/account/account-request.entity';

// Controller
import { WithdrawRequestController } from '@presentation/http/withdraw-request/controllers';

// Adapters
import {
  WithdrawRequestRepositoryAdapter,
  EmailNotificationAdapter,
} from '@infrastructure/adapters/withdraw-request';

// Injection Tokens
import {
  WITHDRAW_REQUEST_REPOSITORY,
  WITHDRAW_NOTIFICATION_PORT,
} from '@shared/constants/injection-tokens';

// Command Handlers
import { CreateFundWithdrawalHandler } from '@core/application/withdraw-request/commands/create-fund-withdrawal/create-fund-withdrawal.handler';
import { CreateRequestCancellationHandler } from '@core/application/withdraw-request/commands/create-request-cancellation/create-request-cancellation.handler';
import { CreateInvestmentRedemptionHandler } from '@core/application/withdraw-request/commands/create-investment-redemption/create-investment-redemption.handler';
import { SubmitWithdrawRequestHandler } from '@core/application/withdraw-request/commands/submit-withdraw-request/submit-withdraw-request.handler';
import { ApproveWithdrawRequestHandler } from '@core/application/withdraw-request/commands/approve-withdraw-request/approve-withdraw-request.handler';
import { RejectWithdrawRequestHandler } from '@core/application/withdraw-request/commands/reject-withdraw-request/reject-withdraw-request.handler';
import { CancelWithdrawRequestHandler } from '@core/application/withdraw-request/commands/cancel-withdraw-request/cancel-withdraw-request.handler';
import { ProcessWithdrawRequestHandler } from '@core/application/withdraw-request/commands/process-withdraw-request/process-withdraw-request.handler';

// Query Handlers
import { GetWithdrawRequestHandler } from '@core/application/withdraw-request/queries/get-withdraw-request/get-withdraw-request.handler';
import { GetWithdrawRequestsHandler } from '@core/application/withdraw-request/queries/get-withdraw-requests/get-withdraw-requests.handler';
import { GetPendingApprovalsHandler } from '@core/application/withdraw-request/queries/get-pending-approvals/get-pending-approvals.handler';

// All Command Handlers
const CommandHandlers = [
  CreateFundWithdrawalHandler,
  CreateRequestCancellationHandler,
  CreateInvestmentRedemptionHandler,
  SubmitWithdrawRequestHandler,
  ApproveWithdrawRequestHandler,
  RejectWithdrawRequestHandler,
  CancelWithdrawRequestHandler,
  ProcessWithdrawRequestHandler,
];

// All Query Handlers
const QueryHandlers = [
  GetWithdrawRequestHandler,
  GetWithdrawRequestsHandler,
  GetPendingApprovalsHandler,
];

@Module({
  imports: [CqrsModule, TypeOrmModule.forFeature([AccountRequestEntity])],
  controllers: [WithdrawRequestController],
  providers: [
    // Adapters
    WithdrawRequestRepositoryAdapter,
    EmailNotificationAdapter,

    // Port bindings
    {
      provide: WITHDRAW_REQUEST_REPOSITORY,
      useExisting: WithdrawRequestRepositoryAdapter,
    },
    {
      provide: WITHDRAW_NOTIFICATION_PORT,
      useExisting: EmailNotificationAdapter,
    },

    // Register all handlers
    ...CommandHandlers,
    ...QueryHandlers,
  ],
  exports: [WITHDRAW_REQUEST_REPOSITORY],
})
export class WithdrawRequestModule {}
