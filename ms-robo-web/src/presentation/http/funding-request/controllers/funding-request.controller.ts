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
  UseInterceptors,
  UploadedFile,
  ParseFilePipe,
  MaxFileSizeValidator,
  FileTypeValidator,
  Inject,
} from '@nestjs/common';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiTags,
  ApiBearerAuth,
  ApiOperation,
  ApiResponse,
  ApiParam,
  ApiConsumes,
  ApiBody,
} from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';
import { Decimal } from 'decimal.js';
import 'multer';
import { PermissionGuard } from '@presentation/http/shared/guards/permission.guard';
import { RequirePermission } from '@presentation/http/shared/decorators/require-permission.decorator';
import { FileStoragePort } from '@core/application/shared/ports/file-storage.port';
import { FILE_STORAGE_PORT } from '@shared/constants/injection-tokens';
import { Permissions } from '@shared/constants/permissions';

// DTOs
import {
  CreateFundingRequestDto,
  QueryFundingRequestsDto,
  RejectFundingRequestDto,
  CreateFundingRequestResponseDto,
  FundingRequestResponseDto,
  FundingRequestListResponseDto,
  FundingRequestStatusChangeResponseDto,
  AttachmentUrlResponseDto,
} from '../dto';

// Commands
import {
  CreateFundingRequestCommand,
  ApproveFundingRequestCommand,
  RejectFundingRequestCommand,
} from '@core/application/funding-request/commands';

// Queries
import {
  GetFundingRequestQuery,
  GetFundingRequestsQuery,
  GetPendingFundingApprovalsQuery,
} from '@core/application/funding-request/queries';

@ApiTags('Funding Requests')
@ApiBearerAuth()
@UseGuards(AuthGuard('jwt'), PermissionGuard)
@Controller({
  path: 'funding-requests',
  version: '1',
})
export class FundingRequestController {
  constructor(
    private readonly commandBus: CommandBus,
    private readonly queryBus: QueryBus,
    @Inject(FILE_STORAGE_PORT)
    private readonly fileStorage: FileStoragePort,
  ) {}

  @Post()
  @UseInterceptors(FileInterceptor('proofOfTransfer'))
  @ApiOperation({ summary: 'Create a funding request with proof of transfer' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['accountId', 'amount', 'currency', 'proofOfTransfer'],
      properties: {
        accountId: {
          type: 'string',
          description: 'Account ID to fund',
          example: 'ACC-00000001',
        },
        amount: {
          type: 'number',
          description: 'Amount to fund',
          example: 10000,
        },
        currency: {
          type: 'string',
          description: 'Currency code (ISO 4217)',
          example: 'SGD',
          default: 'SGD',
        },
        proofOfTransfer: {
          type: 'string',
          format: 'binary',
          description: 'Proof of transfer file (JPEG, PNG, PDF, HEIC)',
        },
      },
    },
  })
  @ApiResponse({
    status: 201,
    description: 'Funding request created successfully',
    type: () => CreateFundingRequestResponseDto,
  })
  async createFundingRequest(
    @Request() req,
    @Body() dto: CreateFundingRequestDto,
    @UploadedFile(
      new ParseFilePipe({
        validators: [
          new MaxFileSizeValidator({ maxSize: 10 * 1024 * 1024 }), // 10MB
          new FileTypeValidator({
            fileType: /(image\/(jpeg|jpg|png|heic)|application\/pdf)/i,
            skipMagicNumbersValidation: true,
          }),
        ],
      }),
    )
    file: Express.Multer.File,
  ): Promise<CreateFundingRequestResponseDto> {
    // Upload file to storage
    const uploadResult = await this.fileStorage.upload(
      file,
      `funding-requests/${req.user.id}`,
    );

    const command = new CreateFundingRequestCommand(
      dto.accountId,
      req.user.id,
      new Decimal(dto.amount),
      dto.currency,
      {
        key: uploadResult.key,
        fileName: uploadResult.fileName,
        mimeType: uploadResult.mimeType,
        size: uploadResult.size,
      },
      req.user.username,
      req.ip,
    );

    const result = await this.commandBus.execute(command);
    return {
      id: result.id,
      status: result.status,
      message: result.message,
    };
  }

  @Get()
  @ApiOperation({ summary: 'List funding requests with filters' })
  @ApiResponse({
    status: 200,
    description: 'List of funding requests',
    type: () => FundingRequestListResponseDto,
  })
  async getFundingRequests(
    @Request() req,
    @Query() query: QueryFundingRequestsDto,
  ): Promise<FundingRequestListResponseDto> {
    const result = await this.queryBus.execute(
      new GetFundingRequestsQuery(
        req.user.id, // Filter by current user
        query.accountId,
        query.status,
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

  @Get('pending-approvals')
  @RequirePermission(Permissions.FUNDING_REQUESTS_APPROVE)
  @ApiOperation({ summary: 'List pending funding approval requests' })
  @ApiResponse({
    status: 200,
    description: 'List of pending funding approval requests',
    type: () => FundingRequestListResponseDto,
  })
  async getPendingApprovals(
    @Query() query: QueryFundingRequestsDto,
  ): Promise<FundingRequestListResponseDto> {
    const result = await this.queryBus.execute(
      new GetPendingFundingApprovalsQuery(
        query.page,
        query.limit,
        query.sortBy,
        query.sortOrder,
      ),
    );

    return this.toPaginatedResponse(result);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a funding request by ID' })
  @ApiParam({ name: 'id', description: 'Request ID' })
  @ApiResponse({
    status: 200,
    description: 'Funding request details',
    type: () => FundingRequestResponseDto,
  })
  async getFundingRequest(
    @Param('id') id: string,
    @Request() req,
  ): Promise<FundingRequestResponseDto> {
    const result = await this.queryBus.execute(
      new GetFundingRequestQuery(id, req.user.id),
    );

    return {
      id: result.id,
      accountId: result.accountId,
      accountName: result.accountName,
      requesterId: result.requesterId,
      requesterName: result.requesterName,
      requestDate: result.requestDate,
      status: result.status,
      statusDisplayName: result.statusDisplayName,
      amount: result.amount,
      currency: result.currency,
      attachment: result.details
        ? {
            attachmentKey: result.details.attachmentKey,
            attachmentName: result.details.attachmentName,
            attachmentType: result.details.attachmentType,
            attachmentSize: result.details.attachmentSize,
          }
        : undefined,
      approverId: result.approverId,
      approverName: result.approverName,
      approvedAt: result.approvedAt,
      rejectionReason: result.rejectionReason,
      processedAt: result.processedAt,
      expiresAt: result.expiresAt,
      createdAt: result.createdAt,
      updatedAt: result.updatedAt,
    };
  }

  @Get(':id/attachment')
  @ApiOperation({ summary: 'Get presigned URL for attachment' })
  @ApiParam({ name: 'id', description: 'Request ID' })
  @ApiResponse({
    status: 200,
    description: 'Presigned URL for attachment',
    type: () => AttachmentUrlResponseDto,
  })
  async getAttachmentUrl(
    @Param('id') id: string,
    @Request() req,
  ): Promise<AttachmentUrlResponseDto> {
    // First get the request to verify access and get attachment key
    const result = await this.queryBus.execute(
      new GetFundingRequestQuery(id, req.user.id),
    );

    if (!result.details?.attachmentKey) {
      throw new Error('Attachment not found');
    }

    const url = await this.fileStorage.getPresignedUrl(
      result.details.attachmentKey,
      3600, // 1 hour
    );

    return {
      url,
      expiresIn: 3600,
    };
  }

  @Post(':id/approve')
  @RequirePermission(Permissions.FUNDING_REQUESTS_APPROVE)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Approve a funding request' })
  @ApiParam({ name: 'id', description: 'Request ID' })
  @ApiResponse({
    status: 200,
    description: 'Request approved',
    type: () => FundingRequestStatusChangeResponseDto,
  })
  async approveRequest(
    @Param('id') id: string,
    @Request() req,
  ): Promise<FundingRequestStatusChangeResponseDto> {
    const command = new ApproveFundingRequestCommand(
      id,
      req.user.id,
      req.user.username,
      req.ip,
    );

    return this.executeStatusChange(command);
  }

  @Post(':id/reject')
  @RequirePermission(Permissions.FUNDING_REQUESTS_APPROVE)
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Reject a funding request' })
  @ApiParam({ name: 'id', description: 'Request ID' })
  @ApiResponse({
    status: 200,
    description: 'Request rejected',
    type: () => FundingRequestStatusChangeResponseDto,
  })
  async rejectRequest(
    @Param('id') id: string,
    @Body() dto: RejectFundingRequestDto,
    @Request() req,
  ): Promise<FundingRequestStatusChangeResponseDto> {
    const command = new RejectFundingRequestCommand(
      id,
      req.user.id,
      dto.rejectionReason,
      req.ip,
    );

    return this.executeStatusChange(command);
  }

  private toPaginatedResponse(result: {
    items: any[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }): FundingRequestListResponseDto {
    return {
      data: result.items,
      total: result.total,
      page: result.page,
      limit: result.limit,
      totalPages: result.totalPages,
    };
  }

  private async executeStatusChange(
    command: object,
  ): Promise<FundingRequestStatusChangeResponseDto> {
    const result = await this.commandBus.execute(command);
    return {
      id: result.id,
      previousStatus: result.previousStatus,
      currentStatus: result.currentStatus,
      message: result.message,
    };
  }
}
