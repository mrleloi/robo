import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, IsEnum, IsDateString } from 'class-validator';
import {
  AccountRequestStatus,
  AccountRequestType,
} from '@persistence/entities/enums';
import { BasePaginationQueryDto } from '@shared/dto/base-pagination-query.dto';

export class QueryWithdrawRequestsDto extends BasePaginationQueryDto {
  @ApiPropertyOptional({
    description: 'Filter by account ID',
    example: 'ACC-00000001',
  })
  @IsOptional()
  @IsString()
  accountId?: string;

  @ApiPropertyOptional({
    description: 'Filter by request type',
    enum: AccountRequestType,
  })
  @IsOptional()
  @IsEnum(AccountRequestType)
  requestType?: AccountRequestType;

  @ApiPropertyOptional({
    description: 'Filter by status',
    enum: AccountRequestStatus,
  })
  @IsOptional()
  @IsEnum(AccountRequestStatus)
  status?: AccountRequestStatus;

  @ApiPropertyOptional({
    description: 'Filter by start date (ISO 8601)',
    example: '2024-01-01T00:00:00Z',
  })
  @IsOptional()
  @IsDateString()
  fromDate?: string;

  @ApiPropertyOptional({
    description: 'Filter by end date (ISO 8601)',
    example: '2024-12-31T23:59:59Z',
  })
  @IsOptional()
  @IsDateString()
  toDate?: string;
}
