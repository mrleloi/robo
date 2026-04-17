import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { CqrsModule } from '@nestjs/cqrs';
import { HttpModule } from '@nestjs/axios';
import { ScheduleModule } from '@nestjs/schedule';
import type { AllConfigType } from '@infrastructure/config';

// Controllers
import {
  OrdersController,
  AccountTradingController,
  AdminOrdersController,
  AdminHoldingsController,
  AdminValuationController,
  TrController,
} from '@presentation/http/trading/controllers';

// Domain Services
import { OrderValidationService } from '@core/domain/trading/services';

// Application Services
import { MonthEndValuationService } from '@core/application/trading/services/month-end-valuation.service';

// Command Handlers
import { PlaceOrderHandler } from '@core/application/trading/commands/place-order/place-order.handler';
import { CancelOrderHandler } from '@core/application/trading/commands/cancel-order/cancel-order.handler';
import { GenerateAllocationOrdersHandler } from '@core/application/trading/commands/generate-allocation-orders/generate-allocation-orders.handler';
import { RetryAdminOrderHandler } from '@core/application/trading/commands/retry-admin-order/retry-admin-order.handler';
import { ReconcileOrdersHandler } from '@core/application/trading/commands/reconcile-orders/reconcile-orders.handler';
import { CreateTrPortfolioRequestHandler } from '@core/application/trading/commands/create-tr-portfolio-request/create-tr-portfolio-request.handler';

// External Adapters
import {
  FnzAuthService,
  FnzOrderAdapter,
  MockFnzOrderAdapter,
} from '@infrastructure/external/fnz';

// Injection Tokens
import { FNZ_ORDER_PORT } from '@shared/constants/injection-tokens';

// Query Handlers
import { GetMyOrdersHandler } from '@core/application/trading/queries/get-my-orders/get-my-orders.handler';
import { GetOrderByIdHandler } from '@core/application/trading/queries/get-order-by-id/get-order-by-id.handler';
import { GetOpenOrdersHandler } from '@core/application/trading/queries/get-open-orders/get-open-orders.handler';
import { GetAccountHoldingsHandler } from '@core/application/trading/queries/get-account-holdings/get-account-holdings.handler';
import { GetAccountBalancesHandler } from '@core/application/trading/queries/get-account-balances/get-account-balances.handler';
import { GetAccountSummaryHandler } from '@core/application/trading/queries/get-account-summary/get-account-summary.handler';
import { GetAdminOrdersHandler } from '@core/application/trading/queries/get-admin-orders/get-admin-orders.handler';
import { GetAdminOrderDetailHandler } from '@core/application/trading/queries/get-admin-order-detail/get-admin-order-detail.handler';
import { GetAllHoldingsHandler } from '@core/application/trading/queries/get-all-holdings/get-all-holdings.handler';
import { GetAdminAccountHoldingsHandler } from '@core/application/trading/queries/get-admin-account-holdings/get-admin-account-holdings.handler';
import { GetTrAccountsHandler } from '@core/application/trading/queries/get-tr-accounts/get-tr-accounts.handler';
import { GetTrCodesHandler } from '@core/application/trading/queries/get-tr-codes/get-tr-codes.handler';

// All Command Handlers
const CommandHandlers = [
  PlaceOrderHandler,
  CancelOrderHandler,
  GenerateAllocationOrdersHandler,
  RetryAdminOrderHandler,
  ReconcileOrdersHandler,
  CreateTrPortfolioRequestHandler,
];

// All Query Handlers
const QueryHandlers = [
  GetMyOrdersHandler,
  GetOrderByIdHandler,
  GetOpenOrdersHandler,
  GetAccountHoldingsHandler,
  GetAccountBalancesHandler,
  GetAccountSummaryHandler,
  GetAdminOrdersHandler,
  GetAdminOrderDetailHandler,
  GetAllHoldingsHandler,
  GetAdminAccountHoldingsHandler,
  GetTrAccountsHandler,
  GetTrCodesHandler,
];

@Module({
  imports: [
    CqrsModule,
    ScheduleModule.forRoot(),
    HttpModule.registerAsync({
      useFactory: (configService: ConfigService<AllConfigType>) => ({
        timeout: configService.get('fnz.timeout', { infer: true }) ?? 30000,
      }),
      inject: [ConfigService],
    }),
  ],
  controllers: [
    OrdersController,
    AccountTradingController,
    AdminOrdersController,
    AdminHoldingsController,
    AdminValuationController,
    TrController,
  ],
  providers: [
    // Domain Services
    OrderValidationService,

    // Application Services
    MonthEndValuationService,

    // FNZ Adapters
    FnzAuthService,
    FnzOrderAdapter,
    MockFnzOrderAdapter,
    {
      provide: FNZ_ORDER_PORT,
      useFactory: (
        configService: ConfigService<AllConfigType>,
        real: FnzOrderAdapter,
        mock: MockFnzOrderAdapter,
      ) => {
        const useMock = configService.get('fnz.useMock', {
          infer: true,
        });
        return useMock ? mock : real;
      },
      inject: [ConfigService, FnzOrderAdapter, MockFnzOrderAdapter],
    },

    // Register all handlers
    ...CommandHandlers,
    ...QueryHandlers,
  ],
  exports: [OrderValidationService, MonthEndValuationService, FNZ_ORDER_PORT],
})
export class TradingModule {}
