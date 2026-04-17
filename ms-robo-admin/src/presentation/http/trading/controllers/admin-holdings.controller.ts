import { Controller, Get, Param, Query, UseGuards } from '@nestjs/common';
import { QueryBus } from '@nestjs/cqrs';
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
  QueryAdminHoldingsDto,
  AdminHoldingListResponseDto,
  AdminAccountHoldingsResponseDto,
} from '../dto';

// Queries
import {
  GetAllHoldingsQuery,
  GetAdminAccountHoldingsQuery,
} from '@core/application/trading/queries';

@ApiTags('Admin Holdings')
@ApiBearerAuth()
@UseGuards(AuthGuard('jwt'), PermissionGuard)
@Controller({
  path: 'admin/holdings',
  version: '1',
})
export class AdminHoldingsController {
  constructor(private readonly queryBus: QueryBus) {}

  @Get()
  @RequirePermission(Permissions.HOLDINGS_READ)
  @ApiOperation({ summary: 'List all holdings (admin)' })
  @ApiResponse({
    status: 200,
    description: 'Paginated list of holdings',
    type: AdminHoldingListResponseDto,
  })
  async listHoldings(
    @Query() query: QueryAdminHoldingsDto,
  ): Promise<AdminHoldingListResponseDto> {
    const result = await this.queryBus.execute(
      new GetAllHoldingsQuery(
        query.page,
        query.limit,
        query.sortBy,
        query.sortOrder,
        query.accountId,
        query.instrumentId,
        query.tradeSource,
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

  @Get('account/:accountId')
  @RequirePermission(Permissions.HOLDINGS_READ)
  @ApiOperation({
    summary: 'Get holdings with valuation for an account (admin)',
  })
  @ApiParam({ name: 'accountId', description: 'Account ID' })
  @ApiResponse({
    status: 200,
    description: 'Account holdings with valuation',
    type: AdminAccountHoldingsResponseDto,
  })
  async getAccountHoldings(
    @Param('accountId') accountId: string,
  ): Promise<AdminAccountHoldingsResponseDto> {
    const result = await this.queryBus.execute(
      new GetAdminAccountHoldingsQuery(accountId),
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
}
