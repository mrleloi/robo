import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsDateString, IsOptional } from 'class-validator';

/**
 * Mixin DTO for date range filtering
 *
 * Provides common date range fields:
 * - fromDate: Start date (ISO 8601 format)
 * - toDate: End date (ISO 8601 format)
 *
 * @example
 * // Use with intersection types for composition
 * class QueryOrdersDto extends PaginationQueryDto implements DateRangeQueryDto {
 *   @ApiPropertyOptional()
 *   @IsOptional()
 *   @IsDateString()
 *   fromDate?: string;
 *
 *   @ApiPropertyOptional()
 *   @IsOptional()
 *   @IsDateString()
 *   toDate?: string;
 * }
 *
 * // Or use the combined class
 * class QueryOrdersDto extends PaginatedDateRangeQueryDto {
 *   // your domain-specific fields
 * }
 */
export class DateRangeQueryDto {
  @ApiPropertyOptional({
    description: 'Filter by start date (ISO 8601 format)',
    example: '2024-01-01',
  })
  @IsOptional()
  @IsDateString()
  fromDate?: string;

  @ApiPropertyOptional({
    description: 'Filter by end date (ISO 8601 format)',
    example: '2024-12-31',
  })
  @IsOptional()
  @IsDateString()
  toDate?: string;
}
