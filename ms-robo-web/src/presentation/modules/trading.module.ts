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
} from '@presentation/http/trading/controllers';

// Domain Services
import { OrderValidationService } from '@core/domain/trading/services';

// Command Handlers
import { PlaceOrderHandler } from '@core/application/trading/commands/place-order/place-order.handler';
import { CancelOrderHandler } from '@core/application/trading/commands/cancel-order/cancel-order.handler';
import { ExecuteOrderHandler } from '@core/application/trading/commands/execute-order/execute-order.handler';
import { GenerateAllocationOrdersHandler } from '@core/application/trading/commands';
import { RetryFailedOrdersHandler } from '@core/application/trading/commands/retry-failed-orders/retry-failed-orders.handler';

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
import { GetValuationHistoryHandler } from '@core/application/trading/queries/get-valuation-history/get-valuation-history.handler';

// Services
import { OrderStatusPollService } from '@core/application/trading/services/order-status-poll.service';

// All Command Handlers
const CommandHandlers = [
  PlaceOrderHandler,
  CancelOrderHandler,
  ExecuteOrderHandler,
  GenerateAllocationOrdersHandler,
  RetryFailedOrdersHandler,
];

// All Query Handlers
const QueryHandlers = [
  GetMyOrdersHandler,
  GetOrderByIdHandler,
  GetOpenOrdersHandler,
  GetAccountHoldingsHandler,
  GetAccountBalancesHandler,
  GetAccountSummaryHandler,
  GetValuationHistoryHandler,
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
  controllers: [OrdersController, AccountTradingController],
  providers: [
    // Domain Services
    OrderValidationService,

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

    // Order Status Polling
    OrderStatusPollService,

    // Register all handlers
    ...CommandHandlers,
    ...QueryHandlers,
  ],
  exports: [OrderValidationService, FNZ_ORDER_PORT],
})
export class TradingModule {}
