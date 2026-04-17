import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Query,
  Request,
  UseGuards,
} from '@nestjs/common';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { PermissionGuard } from '@presentation/http/shared/guards/permission.guard';
import { RequirePermission } from '@presentation/http/shared/decorators/require-permission.decorator';
import { Permissions } from '@shared/constants/permissions';

// Commands
import {
  CreateAdminPortfolioRequestCommand,
  ConfirmPortfolioRequestCommand,
  ApprovePortfolioRequestCommand,
  RejectPortfolioRequestCommand,
  CancelPortfolioRequestCommand,
  ProcessPortfolioRequestCommand,
  DeclineTrRequestCommand,
} from '@core/application/portfolio-request/commands';

// Queries
import {
  GetPortfolioRequestQuery,
  GetPortfolioRequestsQuery,
  GetPendingConfirmationsQuery,
  GetPendingApprovalsQuery,
} from '@core/application/portfolio-request/queries';

// DTOs
import {
  CreateAdminPortfolioRequestDto,
  RejectPortfolioRequestDto,
  CancelPortfolioRequestDto,
  QueryPortfolioRequestsDto,
  PortfolioRequestResponseDto,
  PaginatedPortfolioRequestResponseDto,
  DeclineTrRequestDto,
} from '../dto';

@ApiTags('Portfolio Requests')
@ApiBearerAuth()
@ApiUnauthorizedResponse({
  description: 'Unauthorized - Invalid or missing token',
})
@UseGuards(PermissionGuard)
@Controller({
  path: 'portfolio-requests',
  version: '1',
})
export class PortfolioRequestController {
  constructor(
    private readonly commandBus: CommandBus,
    private readonly queryBus: QueryBus,
  ) {}

  private toPaginatedResponse(result: {
    data: any[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }): PaginatedPortfolioRequestResponseDto {
    return {
      data: result.data.map(PortfolioRequestResponseDto.fromEntity),
      total: result.total,
      page: result.page,
      limit: result.limit,
      totalPages: result.totalPages,
    };
  }

  // ============================================================================
  // User Endpoints
  // ============================================================================

  @ApiOperation({
    summary: 'Get my portfolio requests',
    description: 'Get portfolio requests for the authenticated user',
  })
  @ApiOkResponse({
    type: () => PaginatedPortfolioRequestResponseDto,
    description: 'Paginated list of portfolio requests',
  })
  @Get('my-requests')
  @HttpCode(HttpStatus.OK)
  async getMyRequests(
    @Query() query: QueryPortfolioRequestsDto,
    @Request() req: any,
  ): Promise<PaginatedPortfolioRequestResponseDto> {
    const result = await this.queryBus.execute(
      new GetPortfolioRequestsQuery(
        query.accountId,
        undefined,
        undefined,
        query.requestType,
        query.status,
        query.initiatedBy,
        query.fromDate ? new Date(query.fromDate) : undefined,
        query.toDate ? new Date(query.toDate) : undefined,
        query.page,
        query.limit,
        query.sortBy,
        query.sortOrder,
        req.user.id, // ownerUserId: matches as requester OR target
      ),
    );

    return this.toPaginatedResponse(result);
  }

  @ApiOperation({
    summary: 'Get pending confirmations',
    description: 'Get admin-initiated requests pending user confirmation',
  })
  @ApiOkResponse({
    type: () => PaginatedPortfolioRequestResponseDto,
    description: 'Paginated list of pending confirmations',
  })
  @Get('pending-confirmations')
  @HttpCode(HttpStatus.OK)
  async getPendingConfirmations(
    @Request() req: any,
    @Query('userId') queryUserId?: string,
    @Query('page') page: number = 1,
    @Query('limit') limit: number = 20,
  ): Promise<PaginatedPortfolioRequestResponseDto> {
    const userId = queryUserId ?? req.user.id;
    const result = await this.queryBus.execute(
      new GetPendingConfirmationsQuery(userId, page, limit),
    );

    return this.toPaginatedResponse(result);
  }

  @ApiOperation({
    summary: 'Confirm portfolio request',
    description: 'User confirms an admin-initiated portfolio change request',
  })
  @ApiParam({ name: 'id', description: 'Request ID' })
  @ApiOkResponse({
    type: () => PortfolioRequestResponseDto,
    description: 'The confirmed request (auto-approved)',
  })
  @Post(':id/confirm')
  @HttpCode(HttpStatus.OK)
  async confirmRequest(
    @Param('id') id: string,
    @Request() req: any,
  ): Promise<PortfolioRequestResponseDto> {
    const result = await this.commandBus.execute(
      new ConfirmPortfolioRequestCommand(
        id,
        req.user.id,
        req.user.username ?? req.user.id.toString(),
        req.ip,
      ),
    );

    return PortfolioRequestResponseDto.fromEntity(result.request);
  }

  @ApiOperation({
    summary: 'Cancel portfolio request',
    description: 'Cancel a pending portfolio request',
  })
  @ApiParam({ name: 'id', description: 'Request ID' })
  @ApiOkResponse({
    type: () => PortfolioRequestResponseDto,
    description: 'The cancelled request',
  })
  @Post(':id/cancel')
  @HttpCode(HttpStatus.OK)
  async cancelRequest(
    @Param('id') id: string,
    @Body() dto: CancelPortfolioRequestDto,
    @Request() req: any,
  ): Promise<PortfolioRequestResponseDto> {
    const result = await this.commandBus.execute(
      new CancelPortfolioRequestCommand(
        id,
        req.user.id,
        dto.reason,
        req.user.username ?? req.user.id.toString(),
        req.ip,
      ),
    );

    return PortfolioRequestResponseDto.fromEntity(result.request);
  }

  @ApiOperation({
    summary: 'Decline TR portfolio request',
    description: 'Client declines a TR-initiated portfolio change request',
  })
  @ApiParam({ name: 'id', description: 'Request ID' })
  @ApiOkResponse({
    type: () => PortfolioRequestResponseDto,
    description: 'The declined request',
  })
  @Post(':id/decline')
  @HttpCode(HttpStatus.OK)
  async declineRequest(
    @Param('id') id: string,
    @Body() dto: DeclineTrRequestDto,
    @Request() req: any,
  ): Promise<PortfolioRequestResponseDto> {
    const result = await this.commandBus.execute(
      new DeclineTrRequestCommand(
        id,
        req.user.id,
        dto.reason,
        req.user.username ?? req.user.id.toString(),
        req.ip,
      ),
    );

    return PortfolioRequestResponseDto.fromEntity(result.request);
  }

  // ============================================================================
  // Trader Endpoints
  // ============================================================================

  @ApiOperation({
    summary: 'Create portfolio change request',
    description:
      'Trader creates a portfolio change request for a user with new questionnaire answers',
  })
  @ApiCreatedResponse({
    type: () => PortfolioRequestResponseDto,
    description: 'The created portfolio request',
  })
  @RequirePermission(Permissions.PORTFOLIO_REQUESTS_CREATE)
  @Post('')
  @HttpCode(HttpStatus.CREATED)
  async createAdminRequest(
    @Body() dto: CreateAdminPortfolioRequestDto,
    @Request() req: any,
  ): Promise<PortfolioRequestResponseDto> {
    const result = await this.commandBus.execute(
      new CreateAdminPortfolioRequestCommand(
        req.user.id,
        dto.targetUserId,
        dto.accountId,
        dto.portfolioId,
        dto.suggestedPortfolioId,
        dto.reason,
        dto.answers,
        req.user.username ?? req.user.id.toString(),
        req.ip,
      ),
    );

    return PortfolioRequestResponseDto.fromEntity(result.request);
  }

  @ApiOperation({
    summary: 'Get pending portfolio requests',
    description: 'Get portfolio requests pending approval',
  })
  @ApiOkResponse({
    type: () => PaginatedPortfolioRequestResponseDto,
    description: 'Paginated list of pending portfolio requests',
  })
  @RequirePermission(Permissions.PORTFOLIO_APPROVE)
  @Get('pending-approvals')
  @HttpCode(HttpStatus.OK)
  async getPendingApprovals(
    @Query('page') page: number = 1,
    @Query('limit') limit: number = 20,
  ): Promise<PaginatedPortfolioRequestResponseDto> {
    const result = await this.queryBus.execute(
      new GetPendingApprovalsQuery(page, limit),
    );

    return this.toPaginatedResponse(result);
  }

  @ApiOperation({
    summary: 'Approve portfolio request',
    description: 'Trader approves a portfolio request',
  })
  @ApiParam({ name: 'id', description: 'Request ID' })
  @ApiOkResponse({
    type: () => PortfolioRequestResponseDto,
    description: 'The approved request',
  })
  @RequirePermission(Permissions.PORTFOLIO_APPROVE)
  @Post(':id/approve')
  @HttpCode(HttpStatus.OK)
  async approveRequest(
    @Param('id') id: string,
    @Request() req: any,
  ): Promise<PortfolioRequestResponseDto> {
    const result = await this.commandBus.execute(
      new ApprovePortfolioRequestCommand(
        id,
        req.user.id,
        req.user.username ?? req.user.id.toString(),
        req.ip,
      ),
    );

    return PortfolioRequestResponseDto.fromEntity(result.request);
  }

  @ApiOperation({
    summary: 'Reject portfolio request',
    description: 'Trader rejects a portfolio request',
  })
  @ApiParam({ name: 'id', description: 'Request ID' })
  @ApiOkResponse({
    type: () => PortfolioRequestResponseDto,
    description: 'The rejected request',
  })
  @RequirePermission(Permissions.PORTFOLIO_APPROVE)
  @Post(':id/reject')
  @HttpCode(HttpStatus.OK)
  async rejectRequest(
    @Param('id') id: string,
    @Body() dto: RejectPortfolioRequestDto,
    @Request() req: any,
  ): Promise<PortfolioRequestResponseDto> {
    const result = await this.commandBus.execute(
      new RejectPortfolioRequestCommand(
        id,
        req.user.id,
        dto.reason,
        req.user.username ?? req.user.id.toString(),
        req.ip,
      ),
    );

    return PortfolioRequestResponseDto.fromEntity(result.request);
  }

  @ApiOperation({
    summary: 'Process portfolio request',
    description:
      'Trader processes an approved portfolio request to complete the portfolio assignment',
  })
  @ApiParam({ name: 'id', description: 'Request ID' })
  @ApiOkResponse({
    type: () => PortfolioRequestResponseDto,
    description: 'The processed request',
  })
  @RequirePermission(Permissions.PORTFOLIO_PROCESS)
  @Post(':id/process')
  @HttpCode(HttpStatus.OK)
  async processRequest(
    @Param('id') id: string,
    @Request() req: any,
  ): Promise<PortfolioRequestResponseDto> {
    const result = await this.commandBus.execute(
      new ProcessPortfolioRequestCommand(
        id,
        req.user.username ?? req.user.id.toString(),
        req.ip,
      ),
    );

    return PortfolioRequestResponseDto.fromEntity(result.request);
  }

  // ============================================================================
  // Common Endpoints
  // ============================================================================

  @ApiOperation({
    summary: 'Get portfolio request by ID',
    description: 'Get a specific portfolio request',
  })
  @ApiParam({ name: 'id', description: 'Request ID' })
  @ApiOkResponse({
    type: () => PortfolioRequestResponseDto,
    description: 'The portfolio request',
  })
  @Get(':id')
  @HttpCode(HttpStatus.OK)
  async getRequest(
    @Param('id') id: string,
  ): Promise<PortfolioRequestResponseDto> {
    const result = await this.queryBus.execute(
      new GetPortfolioRequestQuery(id),
    );

    return PortfolioRequestResponseDto.fromEntity(result);
  }

  @ApiOperation({
    summary: 'Get all portfolio requests',
    description: 'Get portfolio requests with filters (trader only)',
  })
  @ApiOkResponse({
    type: () => PaginatedPortfolioRequestResponseDto,
    description: 'Paginated list of portfolio requests',
  })
  @RequirePermission(Permissions.PORTFOLIO_READ)
  @Get()
  @HttpCode(HttpStatus.OK)
  async getAllRequests(
    @Query() query: QueryPortfolioRequestsDto,
  ): Promise<PaginatedPortfolioRequestResponseDto> {
    const result = await this.queryBus.execute(
      new GetPortfolioRequestsQuery(
        query.accountId,
        query.requesterId,
        query.targetUserId,
        query.requestType,
        query.status,
        query.initiatedBy,
        query.fromDate ? new Date(query.fromDate) : undefined,
        query.toDate ? new Date(query.toDate) : undefined,
        query.page,
        query.limit,
        query.sortBy,
        query.sortOrder,
      ),
    );

    return this.toPaginatedResponse(result);
  }
}
