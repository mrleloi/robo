import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, IsEnum } from 'class-validator';
import {
  AccountRequestStatus,
  AccountRequestType,
} from '@persistence/entities/enums';
import { PaginatedDateRangeQueryDto } from '@shared/dto';

/**
 * DTO for querying withdraw requests with pagination and filtering
 */
export class QueryWithdrawRequestsDto extends PaginatedDateRangeQueryDto {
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

  // Override defaults for this domain
  override sortBy?: string = 'requestDate';
}
