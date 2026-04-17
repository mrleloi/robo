import {
  Controller,
  Get,
  Post,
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
import { RequirePermission } from '@presentation/http/shared/decorators/require-permission.decorator';

// DTOs
import {
  CreateFundWithdrawalDto,
  CreateRequestCancellationDto,
  CreateInvestmentRedemptionDto,
  ApproveWithdrawRequestDto,
  RejectWithdrawRequestDto,
  QueryWithdrawRequestsDto,
  WithdrawRequestResponseDto,
  WithdrawRequestListResponseDto,
  CreateWithdrawRequestResponseDto,
  WithdrawRequestStatusChangeResponseDto,
} from '../dto';

// Commands
import {
  CreateFundWithdrawalCommand,
  CreateRequestCancellationCommand,
  CreateInvestmentRedemptionCommand,
  SubmitWithdrawRequestCommand,
  ApproveWithdrawRequestCommand,
  RejectWithdrawRequestCommand,
  CancelWithdrawRequestCommand,
  ProcessWithdrawRequestCommand,
} from '@core/application/withdraw-request/commands';

// Queries
import {
  GetWithdrawRequestQuery,
  GetWithdrawRequestsQuery,
  GetPendingApprovalsQuery,
} from '@core/application/withdraw-request/queries';

@ApiTags('Withdraw Requests')
@ApiBearerAuth()
@UseGuards(AuthGuard('jwt'), PermissionGuard)
@Controller({
  path: 'withdraw-requests',
  version: '1',
})
export class WithdrawRequestController {
  constructor(
    private readonly commandBus: CommandBus,
    private readonly queryBus: QueryBus,
  ) {}

  @Post('fund-withdrawal')
  @ApiOperation({ summary: 'Create a fund withdrawal request' })
  @ApiResponse({
    status: 201,
    description: 'Request created successfully',
    type: () => CreateWithdrawRequestResponseDto,
  })
  async createFundWithdrawal(
    @Request() req,
    @Body() dto: CreateFundWithdrawalDto,
  ): Promise<CreateWithdrawRequestResponseDto> {
    const command = new CreateFundWithdrawalCommand(
      dto.accountId,
      req.user.id,
      new Decimal(dto.amount),
      dto.currency,
      {
        bankAccountNumber: dto.bankAccountNumber,
        bankName: dto.bankName,
        bankCode: dto.bankCode,
        beneficiaryName: dto.beneficiaryName,
        withdrawalMethod: dto.withdrawalMethod,
        purpose: dto.purpose,
      },
      req.user.username,
      req.ip,
    );

    return this.executeCreateCommand(command);
  }

  @Post('request-cancellation')
  @ApiOperation({ summary: 'Create a request cancellation' })
  @ApiResponse({
    status: 201,
    description: 'Cancellation request created successfully',
    type: () => CreateWithdrawRequestResponseDto,
  })
  async createRequestCancellation(
    @Request() req,
    @Body() dto: CreateRequestCancellationDto,
  ): Promise<CreateWithdrawRequestResponseDto> {
    const command = new CreateRequestCancellationCommand(
      dto.accountId,
      req.user.id,
      dto.originalRequestId,
      dto.cancellationReason,
      req.user.username,
      req.ip,
    );

    return this.executeCreateCommand(command);
  }

  @Post('investment-redemption')
  @ApiOperation({ summary: 'Create an investment redemption request' })
  @ApiResponse({
    status: 201,
    description: 'Redemption request created successfully',
    type: () => CreateWithdrawRequestResponseDto,
  })
  async createInvestmentRedemption(
    @Request() req,
    @Body() dto: CreateInvestmentRedemptionDto,
  ): Promise<CreateWithdrawRequestResponseDto> {
    const command = new CreateInvestmentRedemptionCommand(
      dto.accountId,
      req.user.id,
      dto.holdingId ?? null,
      dto.instrumentId ?? null,
      dto.instrumentCode ?? null,
      dto.instrumentName ?? null,
      dto.quantity ?? null,
      dto.redemptionType,
      dto.settlementCurrency,
      dto.estimatedValue ? new Decimal(dto.estimatedValue) : null,
      req.user.username,
      req.ip,
    );

    return this.executeCreateCommand(command);
  }

  @Get()
  @ApiOperation({ summary: 'List withdraw requests with filters' })
  @ApiResponse({
    status: 200,
    description: 'List of withdraw requests',
    type: () => WithdrawRequestListResponseDto,
  })
  async getWithdrawRequests(
    @Request() req,
    @Query() query: QueryWithdrawRequestsDto,
  ): Promise<WithdrawRequestListResponseDto> {
    const result = await this.queryBus.execute(
      new GetWithdrawRequestsQuery(
        {
          accountId: query.accountId,
          requesterId: req.user.id, // Filter by current user
          requestType: query.requestType,
          status: query.status,
          fromDate: query.fromDate ? new Date(query.fromDate) : undefined,
          toDate: query.toDate ? new Date(query.toDate) : undefined,
        },
        query.page,
        query.limit,
        query.sortBy,
        query.sortOrder,
      ),
    );

    return this.toPaginatedResponse(result);
  }

  @Get('pending-approvals')
  @RequirePermission('withdraw-requests:approve')
  @ApiOperation({ summary: 'List pending approval requests' })
  @ApiResponse({
    status: 200,
    description: 'List of pending approval requests',
    type: () => WithdrawRequestListResponseDto,
  })
  async getPendingApprovals(
    @Query() query: QueryWithdrawRequestsDto,
  ): Promise<WithdrawRequestListResponseDto> {
    const result = await this.queryBus.execute(
      new GetPendingApprovalsQuery(
        query.page,
        query.limit,
        query.sortBy,
        query.sortOrder,
      ),
    );

    return this.toPaginatedResponse(result);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a withdraw request by ID' })
  @ApiParam({ name: 'id', description: 'Request ID' })
  @ApiResponse({
    status: 200,
    description: 'Withdraw request details',
    type: () => WithdrawRequestResponseDto,
  })
  async getWithdrawRequest(
    @Param('id') id: string,
    @Request() req,
  ): Promise<WithdrawRequestResponseDto> {
    const result = await this.queryBus.execute(
      new GetWithdrawRequestQuery(id, req.user.id),
    );

    return result;
  }

  @Post(':id/submit')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Submit a request for approval' })
  @ApiParam({ name: 'id', description: 'Request ID' })
  @ApiResponse({
    status: 200,
    description: 'Request submitted for approval',
    type: () => WithdrawRequestStatusChangeResponseDto,
  })
  async submitRequest(
    @Param('id') id: string,
    @Request() req,
  ): Promise<WithdrawRequestStatusChangeResponseDto> {
    const command = new SubmitWithdrawRequestCommand(
      id,
      req.user.username,
      req.ip,
    );

    return this.executeStatusChange(command);
  }

  @Post(':id/approve')
  @RequirePermission('withdraw-requests:approve')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Approve a withdraw request' })
  @ApiParam({ name: 'id', description: 'Request ID' })
  @ApiResponse({
    status: 200,
    description: 'Request approved',
    type: () => WithdrawRequestStatusChangeResponseDto,
  })
  async approveRequest(
    @Param('id') id: string,
    @Body() dto: ApproveWithdrawRequestDto,
    @Request() req,
  ): Promise<WithdrawRequestStatusChangeResponseDto> {
    const command = new ApproveWithdrawRequestCommand(
      id,
      req.user.id,
      dto.notes,
      req.user.username,
      req.ip,
    );

    return this.executeStatusChange(command);
  }

  @Post(':id/reject')
  @RequirePermission('withdraw-requests:approve')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Reject a withdraw request' })
  @ApiParam({ name: 'id', description: 'Request ID' })
  @ApiResponse({
    status: 200,
    description: 'Request rejected',
    type: () => WithdrawRequestStatusChangeResponseDto,
  })
  async rejectRequest(
    @Param('id') id: string,
    @Body() dto: RejectWithdrawRequestDto,
    @Request() req,
  ): Promise<WithdrawRequestStatusChangeResponseDto> {
    const command = new RejectWithdrawRequestCommand(
      id,
      req.user.id,
      dto.rejectionReason,
      req.user.username,
      req.ip,
    );

    return this.executeStatusChange(command);
  }

  @Post(':id/cancel')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Cancel a withdraw request' })
  @ApiParam({ name: 'id', description: 'Request ID' })
  @ApiResponse({
    status: 200,
    description: 'Request cancelled',
    type: () => WithdrawRequestStatusChangeResponseDto,
  })
  async cancelRequest(
    @Param('id') id: string,
    @Request() req,
  ): Promise<WithdrawRequestStatusChangeResponseDto> {
    const command = new CancelWithdrawRequestCommand(
      id,
      req.user.username,
      req.user.id,
      req.ip,
    );

    return this.executeStatusChange(command);
  }

  @Post(':id/process')
  @RequirePermission('withdraw-requests:process')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Process an approved withdraw request' })
  @ApiParam({ name: 'id', description: 'Request ID' })
  @ApiResponse({
    status: 200,
    description: 'Request processed',
    type: () => WithdrawRequestStatusChangeResponseDto,
  })
  async processRequest(
    @Param('id') id: string,
    @Request() req,
  ): Promise<WithdrawRequestStatusChangeResponseDto> {
    const command = new ProcessWithdrawRequestCommand(
      id,
      req.user.username,
      req.ip,
    );

    return this.executeStatusChange(command);
  }

  private async executeCreateCommand(
    command: object,
  ): Promise<CreateWithdrawRequestResponseDto> {
    const result = await this.commandBus.execute(command);
    return {
      id: result.id,
      status: result.status,
      message: result.message,
    };
  }

  private toPaginatedResponse(result: {
    data: any[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }): WithdrawRequestListResponseDto {
    return {
      data: result.data,
      total: result.total,
      page: result.page,
      limit: result.limit,
      totalPages: result.totalPages,
    };
  }

  private async executeStatusChange(
    command: object,
  ): Promise<WithdrawRequestStatusChangeResponseDto> {
    const result = await this.commandBus.execute(command);
    return {
      id: result.id,
      previousStatus: result.previousStatus,
      currentStatus: result.currentStatus,
      message: result.message,
    };
  }
}
