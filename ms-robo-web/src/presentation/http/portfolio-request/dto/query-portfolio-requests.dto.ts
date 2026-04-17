import { ApiPropertyOptional } from '@nestjs/swagger';
import {
  AccountRequestStatus,
  AccountRequestType,
} from '@persistence/entities/enums';
import { Type } from 'class-transformer';
import { IsNumber, IsOptional, IsString } from 'class-validator';
import { PaginatedDateRangeQueryDto } from '@shared/dto';

/**
 * DTO for querying portfolio requests with pagination and filtering
 */
export class QueryPortfolioRequestsDto extends PaginatedDateRangeQueryDto {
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
    enum: ['user', 'admin', 'tr'],
    example: 'user',
  })
  @IsString()
  @IsOptional()
  initiatedBy?: 'user' | 'admin' | 'tr';

  // Override defaults for this domain
  override sortBy?: string = 'requestDate';
}
