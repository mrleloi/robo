import {
  Controller,
  Get,
  Post,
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
import { PermissionGuard } from '@presentation/http/shared/guards/permission.guard';
import { RequirePermission } from '@presentation/http/shared/decorators/require-permission.decorator';
import { Permissions } from '@shared/constants/permissions';

// DTOs
import {
  QueryAdminOrdersDto,
  AdminOrderListResponseDto,
  AdminOrderResponseDto,
  RetryOrderResponseDto,
  ReconcileOrdersResponseDto,
} from '../dto';

// Queries
import {
  GetAdminOrdersQuery,
  GetAdminOrderDetailQuery,
} from '@core/application/trading/queries';

// Commands
import {
  RetryAdminOrderCommand,
  ReconcileOrdersCommand,
} from '@core/application/trading/commands';

@ApiTags('Admin Orders')
@ApiBearerAuth()
@UseGuards(AuthGuard('jwt'), PermissionGuard)
@Controller({
  path: 'admin/orders',
  version: '1',
})
export class AdminOrdersController {
  constructor(
    private readonly commandBus: CommandBus,
    private readonly queryBus: QueryBus,
  ) {}

  @Get()
  @RequirePermission(Permissions.ORDERS_READ)
  @ApiOperation({ summary: 'List all orders (admin)' })
  @ApiResponse({
    status: 200,
    description: 'Paginated list of orders',
    type: AdminOrderListResponseDto,
  })
  async listOrders(
    @Query() query: QueryAdminOrdersDto,
  ): Promise<AdminOrderListResponseDto> {
    const result = await this.queryBus.execute(
      new GetAdminOrdersQuery(
        query.page,
        query.limit,
        query.sortBy,
        query.sortOrder,
        query.accountId,
        query.instrumentId,
        query.transStatus,
        query.transCode,
        query.fromDate,
        query.toDate,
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

  @Get(':id')
  @RequirePermission(Permissions.ORDERS_READ)
  @ApiOperation({ summary: 'Get order detail (admin)' })
  @ApiParam({ name: 'id', description: 'Order ID' })
  @ApiResponse({
    status: 200,
    description: 'Order details',
    type: AdminOrderResponseDto,
  })
  async getOrderDetail(
    @Param('id') id: string,
  ): Promise<AdminOrderResponseDto> {
    const result = await this.queryBus.execute(
      new GetAdminOrderDetailQuery(id),
    );

    return {
      id: result.id,
      accountId: result.accountId,
      accountName: result.accountName,
      instrumentId: result.instrumentId,
      instrumentName: result.instrumentName,
      instrumentSymbol: result.instrumentSymbol,
      transCode: result.side?.toUpperCase() ?? null,
      transStatus: result.status,
      side: result.side,
      orderType: result.orderType,
      quantity: result.quantity,
      fPrice: result.price,
      fAmount: result.amount,
      fCurrency: result.fCurrency,
      bCurrency: result.bCurrency,
      fbCurrRate: result.fbCurrRate,
      transRefCode: result.transRefCode ?? '',
      eTransCode: result.eTransCode,
      lastBizDate: result.orderDate,
      settlementDate: result.settlementDate,
      description: result.description,
      remarks: result.remarks,
      createdAt: result.createdAt,
      updatedAt: result.updatedAt,
    };
  }

  @Post('reconcile')
  @HttpCode(HttpStatus.OK)
  @RequirePermission(Permissions.ORDERS_MANAGE)
  @ApiOperation({ summary: 'Trigger manual order reconciliation' })
  @ApiResponse({
    status: 200,
    description: 'Reconciliation summary',
    type: ReconcileOrdersResponseDto,
  })
  async reconcileOrders(@Request() req): Promise<ReconcileOrdersResponseDto> {
    const result = await this.commandBus.execute(
      new ReconcileOrdersCommand(req.user.id, req.ip),
    );

    return {
      totalProcessed: result.totalProcessed,
      totalUpdated: result.totalUpdated,
      filledCount: result.filledCount,
      rejectedCount: result.rejectedCount,
      unchangedCount: result.unchangedCount,
      message: result.message,
    };
  }

  @Post(':id/retry')
  @HttpCode(HttpStatus.OK)
  @RequirePermission(Permissions.ORDERS_MANAGE)
  @ApiOperation({ summary: 'Retry a rejected order' })
  @ApiParam({ name: 'id', description: 'Order ID' })
  @ApiResponse({
    status: 200,
    description: 'Order retry result',
    type: RetryOrderResponseDto,
  })
  async retryOrder(
    @Param('id') id: string,
    @Request() req,
  ): Promise<RetryOrderResponseDto> {
    const result = await this.commandBus.execute(
      new RetryAdminOrderCommand(id, req.user.id, req.ip),
    );

    return {
      orderId: result.orderId,
      transRefCode: result.transRefCode,
      previousStatus: result.previousStatus,
      currentStatus: result.currentStatus,
      eTransCode: result.eTransCode,
      message: result.message,
    };
  }
}
