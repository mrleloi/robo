import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, IsIn } from 'class-validator';
import { TradeSource } from '@persistence/entities';
import { BaseAccountInstrumentQueryDto } from './base-account-instrument-query.dto';

export class QueryAdminHoldingsDto extends BaseAccountInstrumentQueryDto {
  @ApiPropertyOptional({
    description: 'Filter by trade source',
    enum: TradeSource,
  })
  @IsOptional()
  @IsIn(Object.values(TradeSource))
  tradeSource?: TradeSource;

  @ApiPropertyOptional({
    description: 'Sort by field',
    example: 'lastBizDate',
    default: 'lastBizDate',
  })
  @IsOptional()
  @IsString()
  sortBy?: string = 'lastBizDate';
}
