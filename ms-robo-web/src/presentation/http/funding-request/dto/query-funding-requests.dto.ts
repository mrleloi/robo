import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, IsEnum } from 'class-validator';
import { AccountRequestStatus } from '@persistence/entities/enums';
import { PaginatedDateRangeQueryDto } from '@shared/dto';

/**
 * DTO for querying funding requests with pagination and filtering
 */
export class QueryFundingRequestsDto extends PaginatedDateRangeQueryDto {
  @ApiPropertyOptional({
    description: 'Filter by account ID',
    example: 'ACC-00000001',
  })
  @IsOptional()
  @IsString()
  accountId?: string;

  @ApiPropertyOptional({
    description: 'Filter by status',
    enum: AccountRequestStatus,
  })
  @IsOptional()
  @IsEnum(AccountRequestStatus)
  status?: AccountRequestStatus;

  // Override defaults for this domain
  override limit?: number = 10;
  override sortBy?: string = 'requestDate';
}
