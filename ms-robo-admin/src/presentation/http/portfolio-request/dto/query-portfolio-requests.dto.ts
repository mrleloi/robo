import { ApiPropertyOptional } from '@nestjs/swagger';
import {
  AccountRequestStatus,
  AccountRequestType,
} from '@persistence/entities/enums';
import { Type } from 'class-transformer';
import { IsDateString, IsNumber, IsOptional, IsString } from 'class-validator';
import { BasePaginationQueryDto } from '@shared/dto/base-pagination-query.dto';

/**
 * DTO for querying portfolio requests
 */
export class QueryPortfolioRequestsDto extends BasePaginationQueryDto {
  @ApiPropertyOptional({
    description: 'Filter by account ID',
    example: 'ACC-00000001',
  })
  @IsString()
  @IsOptional()
  accountId?: string;

  @ApiPropertyOptional({
    description: 'Filter by requester user ID',
    example: 123,
  })
  @Type(() => Number)
  @IsNumber()
  @IsOptional()
  requesterId?: number;

  @ApiPropertyOptional({
    description: 'Filter by target user ID (for admin-initiated requests)',
    example: 456,
  })
  @Type(() => Number)
  @IsNumber()
  @IsOptional()
  targetUserId?: number;

  @ApiPropertyOptional({
    description: 'Filter by request type',
    enum: [
      AccountRequestType.PORTFOLIO_ASSIGNMENT,
      AccountRequestType.PORTFOLIO_CHANGE,
    ],
    example: AccountRequestType.PORTFOLIO_ASSIGNMENT,
  })
  @IsString()
  @IsOptional()
  requestType?: AccountRequestType;

  @ApiPropertyOptional({
    description: 'Filter by status',
    enum: AccountRequestStatus,
    example: AccountRequestStatus.PENDING_APPROVAL,
  })
  @IsString()
  @IsOptional()
  status?: AccountRequestStatus;

  @ApiPropertyOptional({
    description: 'Filter by initiator (user or admin)',
    enum: ['user', 'admin'],
    example: 'user',
  })
  @IsString()
  @IsOptional()
  initiatedBy?: 'user' | 'admin';

  @ApiPropertyOptional({
    description: 'Filter by date range start',
    example: '2024-01-01',
  })
  @IsDateString()
  @IsOptional()
  fromDate?: string;

  @ApiPropertyOptional({
    description: 'Filter by date range end',
    example: '2024-12-31',
  })
  @IsDateString()
  @IsOptional()
  toDate?: string;
}
