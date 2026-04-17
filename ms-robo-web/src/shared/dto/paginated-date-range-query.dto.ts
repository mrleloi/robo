import { IntersectionType } from '@nestjs/swagger';
import { PaginationQueryDto } from './pagination-query.dto';
import { DateRangeQueryDto } from './date-range-query.dto';

/**
 * Combined DTO for queries with pagination and date range filtering
 *
 * Extends PaginationQueryDto with date range fields.
 * Use this as a base class for request query DTOs that need both features.
 *
 * @example
 * class QueryFundingRequestsDto extends PaginatedDateRangeQueryDto {
 *   @ApiPropertyOptional()
 *   @IsOptional()
 *   @IsString()
 *   accountId?: string;
 *
 *   @ApiPropertyOptional({ enum: AccountRequestStatus })
 *   @IsOptional()
 *   @IsEnum(AccountRequestStatus)
 *   status?: AccountRequestStatus;
 * }
 */
export class PaginatedDateRangeQueryDto extends IntersectionType(
  PaginationQueryDto,
  DateRangeQueryDto,
) {}
