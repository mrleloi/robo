import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, IsDate } from 'class-validator';
import { Type } from 'class-transformer';
import { BaseAccountInstrumentQueryDto } from './base-account-instrument-query.dto';

export class QueryAdminOrdersDto extends BaseAccountInstrumentQueryDto {
  @ApiPropertyOptional({
    description: 'Filter by transaction status',
    example: 'pending',
  })
  @IsOptional()
  @IsString()
  transStatus?: string;

  @ApiPropertyOptional({
    description: 'Filter by transaction code (e.g. BUY, SELL)',
    example: 'BUY',
  })
  @IsOptional()
  @IsString()
  transCode?: string;

  @ApiPropertyOptional({
    description: 'From date filter',
    example: '2024-01-01T00:00:00.000Z',
  })
  @IsOptional()
  @Type(() => Date)
  @IsDate()
  fromDate?: Date;

  @ApiPropertyOptional({
    description: 'To date filter',
    example: '2024-12-31T23:59:59.999Z',
  })
  @IsOptional()
  @Type(() => Date)
  @IsDate()
  toDate?: Date;

  @ApiPropertyOptional({
    description: 'Sort by field',
    example: 'lastBizDate',
    default: 'lastBizDate',
  })
  @IsOptional()
  @IsString()
  sortBy?: string = 'lastBizDate';
}
