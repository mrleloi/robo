import {
  Controller,
  Get,
  Post,
  Patch,
  Body,
  Param,
  Query,
  UseGuards,
  Request,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import {
  ApiTags,
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiParam,
} from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';
import { Decimal } from 'decimal.js';
import { PermissionGuard } from '@presentation/http/shared/guards/permission.guard';
import { TrAccessService } from '@core/application/shared/services';
import { RequirePermission } from '@presentation/http/shared/decorators/require-permission.decorator';
import { Permissions } from '@shared/constants/permissions';

// DTOs
import {
  PlaceOrderDto,
  ExecuteOrderDto,
  QueryOrdersDto,
  GenerateOrdersDto,
  GenerateOrdersResponseDto,
  PlaceOrderResponseDto,
  CancelOrderResponseDto,
  OrderResponseDto,
  OrderListResponseDto,
  OpenOrdersResponseDto,
  AccountHoldingsResponseDto,
  AccountBalancesResponseDto,
  AccountSummaryResponseDto,
  ValuationHistoryQueryDto,
  ValuationHistoryResponseDto,
} from '../dto';

// Commands
import {
  PlaceOrderCommand,
  CancelOrderCommand,
  ExecuteOrderCommand,
  GenerateAllocationOrdersCommand,
} from '@core/application/trading/commands';

// Queries
import {
  GetMyOrdersQuery,
  GetOrderByIdQuery,
  GetOpenOrdersQuery,
  GetAccountHoldingsQuery,
  GetAccountBalancesQuery,
  GetAccountSummaryQuery,
  GetValuationHistoryQuery,
} from '@core/application/trading/queries';

@ApiTags('Trading')
@ApiBearerAuth()
@UseGuards(AuthGuard('jwt'), PermissionGuard)
@Controller({
  path: 'orders',
  version: '1',
})
export class OrdersController {
  constructor(
    private readonly commandBus: CommandBus,
    private readonly queryBus: QueryBus,
  ) {}

  @Post()
  @ApiOperation({ summary: 'Place a buy or sell order' })
  @ApiResponse({
    status: 201,
    description: 'Order placed successfully',
    type: PlaceOrderResponseDto,
  })
  async placeOrder(
    @Request() req,
    @Body() dto: PlaceOrderDto,
  ): Promise<PlaceOrderResponseDto> {
    const command = new PlaceOrderCommand(
      dto.accountId,
      req.user.id,
      dto.instrumentId,
      dto.side,
      dto.orderType,
      dto.quantity,
      dto.limitPrice ? new Decimal(dto.limitPrice) : null,
      req.user.username,
      req.ip,
    );

    const result = await this.commandBus.execute(command);
    return {
      orderId: result.orderId,
      transRefCode: result.transRefCode,
      status: result.status,
      message: result.message,
      settlementDate: result.settlementDate,
    };
  }

  @Get()
  @ApiOperation({ summary: 'List my orders with filters' })
  @ApiResponse({
    status: 200,
    description: 'List of orders',
    type: OrderListResponseDto,
  })
  async getMyOrders(
    @Request() req,
    @Query() query: QueryOrdersDto,
  ): Promise<OrderListResponseDto> {
    const result = await this.queryBus.execute(
      new GetMyOrdersQuery(
        req.user.id,
        query.accountId,
        query.instrumentId,
        query.status,
        query.side,
        query.fromDate ? new Date(query.fromDate) : undefined,
        query.toDate ? new Date(query.toDate) : undefined,
        query.page,
        query.limit,
        query.sortBy,
        query.sortOrder,
      ),
    );

    return {
      items: result.items,
      total: result.total,
      page: result.page,
      limit: result.limit,
      totalPages: result.totalPages,
    };
  }

  @Get('open')
  @ApiOperation({ summary: 'List my open/pending orders' })
  @ApiResponse({
    status: 200,
    description: 'List of open orders',
    type: OpenOrdersResponseDto,
  })
  async getOpenOrders(
    @Request() req,
    @Query('accountId') accountId?: string,
  ): Promise<OpenOrdersResponseDto> {
    const result = await this.queryBus.execute(
      new GetOpenOrdersQuery(req.user.id, accountId),
    );

    return {
      orders: result.orders,
    };
  }

  @Post('generate')
  @HttpCode(HttpStatus.OK)
  @RequirePermission(Permissions.ORDERS_MANAGE)
  @ApiOperation({
    summary: 'Manually trigger order generation for an account',
  })
  @ApiResponse({
    status: 200,
    description: 'Orders generated successfully',
    type: GenerateOrdersResponseDto,
  })
  async generateOrders(
    @Request() req,
    @Body() dto: GenerateOrdersDto,
  ): Promise<GenerateOrdersResponseDto> {
    const command = new GenerateAllocationOrdersCommand(
      dto.accountId,
      new Decimal(dto.amount),
      dto.currency,
      dto.fundingRequestId ?? `MANUAL-${Date.now()}`,
      req.user.username ?? req.user.id,
      req.ip,
    );

    const result = await this.commandBus.execute(command);
    return {
      ordersGenerated: result.ordersGenerated,
      portfolioId: result.portfolioId,
      message: result.message,
      orders: result.orders,
    };
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get order by ID' })
  @ApiParam({ name: 'id', description: 'Order ID' })
  @ApiResponse({
    status: 200,
    description: 'Order details',
    type: OrderResponseDto,
  })
  async getOrderById(
    @Param('id') id: string,
    @Request() req,
  ): Promise<OrderResponseDto> {
    const result = await this.queryBus.execute(
      new GetOrderByIdQuery(id, req.user.id),
    );

    return {
      id: result.id,
      transRefCode: result.transRefCode,
      accountId: result.accountId,
      accountName: result.accountName,
      instrumentId: result.instrumentId,
      instrumentName: result.instrumentName,
      instrumentSymbol: result.instrumentSymbol,
      side: result.side,
      orderType: result.orderType,
      quantity: result.quantity,
      price: result.price,
      amount: result.amount,
      currency: result.currency,
      status: result.status,
      orderDate: result.orderDate,
      settlementDate: result.settlementDate,
      description: result.description,
      createdAt: result.createdAt,
      updatedAt: result.updatedAt,
    };
  }

  @Post(':id/cancel')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Cancel an order' })
  @ApiParam({ name: 'id', description: 'Order ID' })
  @ApiResponse({
    status: 200,
    description: 'Order cancelled',
    type: CancelOrderResponseDto,
  })
  async cancelOrder(
    @Param('id') id: string,
    @Request() req,
  ): Promise<CancelOrderResponseDto> {
    const command = new CancelOrderCommand(
      id,
      req.user.id,
      req.user.username,
      req.ip,
    );

    const result = await this.commandBus.execute(command);
    return {
      orderId: result.orderId,
      transRefCode: result.transRefCode,
      previousStatus: result.previousStatus,
      currentStatus: result.currentStatus,
      message: result.message,
    };
  }

  @Patch(':id/execute')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Execute (fill) an order' })
  @ApiParam({ name: 'id', description: 'Order ID' })
  @ApiResponse({
    status: 200,
    description: 'Order executed successfully',
  })
  async executeOrder(
    @Param('id') id: string,
    @Body() dto: ExecuteOrderDto,
    @Request() req,
  ) {
    return this.commandBus.execute(
      new ExecuteOrderCommand(
        id,
        req.user.id,
        req.ip,
        dto.executionPrice ? new Decimal(dto.executionPrice) : undefined,
        dto.executedQuantity,
      ),
    );
  }
}

@ApiTags('Trading')
@ApiBearerAuth()
@UseGuards(AuthGuard('jwt'), PermissionGuard)
@Controller({
  path: 'accounts',
  version: '1',
})
export class AccountTradingController {
  constructor(
    private readonly queryBus: QueryBus,
    private readonly trAccessService: TrAccessService,
  ) {}

  @Get(':id/holdings')
  @ApiOperation({ summary: 'Get account holdings with valuation' })
  @ApiParam({ name: 'id', description: 'Account ID' })
  @ApiResponse({
    status: 200,
    description: 'Account holdings',
    type: AccountHoldingsResponseDto,
  })
  async getAccountHoldings(
    @Param('id') id: string,
    @Query('userId') queryUserId: string,
    @Request() req,
  ): Promise<AccountHoldingsResponseDto> {
    const userId = await this.trAccessService.resolveUserId(req, queryUserId);
    const result = await this.queryBus.execute(
      new GetAccountHoldingsQuery(id, userId),
    );

    return {
      accountId: result.accountId,
      holdings: result.holdings,
      totalMarketValue: result.totalMarketValue,
      totalCostBasis: result.totalCostBasis,
      totalUnrealizedPL: result.totalUnrealizedPL,
      totalUnrealizedPLPercent: result.totalUnrealizedPLPercent,
      currency: result.currency,
    };
  }

  @Get(':id/balances')
  @ApiOperation({ summary: 'Get account cash balances' })
  @ApiParam({ name: 'id', description: 'Account ID' })
  @ApiResponse({
    status: 200,
    description: 'Account balances',
    type: AccountBalancesResponseDto,
  })
  async getAccountBalances(
    @Param('id') id: string,
    @Query('userId') queryUserId: string,
    @Request() req,
  ): Promise<AccountBalancesResponseDto> {
    const userId = await this.trAccessService.resolveUserId(req, queryUserId);
    const result = await this.queryBus.execute(
      new GetAccountBalancesQuery(id, userId),
    );

    return {
      accountId: result.accountId,
      balances: result.balances,
      totalInBaseCurrency: result.totalInBaseCurrency,
      baseCurrency: result.baseCurrency,
    };
  }

  @Get(':id/summary')
  @ApiOperation({ summary: 'Get account summary' })
  @ApiParam({ name: 'id', description: 'Account ID' })
  @ApiResponse({
    status: 200,
    description: 'Account summary',
    type: AccountSummaryResponseDto,
  })
  async getAccountSummary(
    @Param('id') id: string,
    @Query('userId') queryUserId: string,
    @Request() req,
  ): Promise<AccountSummaryResponseDto> {
    const userId = await this.trAccessService.resolveUserId(req, queryUserId);
    const result = await this.queryBus.execute(
      new GetAccountSummaryQuery(id, userId),
    );

    return {
      accountId: result.accountId,
      accountName: result.accountName,
      totalValue: result.totalValue,
      cashBalance: result.cashBalance,
      holdingsValue: result.holdingsValue,
      totalCostBasis: result.totalCostBasis,
      totalUnrealizedPL: result.totalUnrealizedPL,
      totalUnrealizedPLPercent: result.totalUnrealizedPLPercent,
      holdingsCount: result.holdingsCount,
      openOrdersCount: result.openOrdersCount,
      currency: result.currency,
    };
  }

  @Get(':id/valuation-history')
  @ApiOperation({ summary: 'Get monthly valuation history for an account' })
  @ApiParam({ name: 'id', description: 'Account ID' })
  @ApiResponse({
    status: 200,
    description: 'Valuation history',
    type: ValuationHistoryResponseDto,
  })
  async getValuationHistory(
    @Param('id') id: string,
    @Query() query: ValuationHistoryQueryDto,
    @Query('userId') queryUserId: string,
    @Request() req,
  ): Promise<ValuationHistoryResponseDto> {
    const userId = await this.trAccessService.resolveUserId(req, queryUserId);
    const result = await this.queryBus.execute(
      new GetValuationHistoryQuery(id, userId, query.months),
    );

    return {
      accountId: result.accountId,
      data: result.data,
      currency: result.currency,
    };
  }
}
