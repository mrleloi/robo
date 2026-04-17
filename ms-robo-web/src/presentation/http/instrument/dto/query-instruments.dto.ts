import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional, IsString, IsEnum } from 'class-validator';
import { AssetClass, Market, EntityStatus } from '@persistence/entities';
import { PaginationQueryDto } from '@shared/dto';

export type ExportFormat = 'csv' | 'json';

export class QueryInstrumentsDto extends PaginationQueryDto {
  @ApiPropertyOptional({
    enum: AssetClass,
    description: 'Filter by asset class',
  })
  @IsOptional()
  @IsEnum(AssetClass)
  assetClass?: AssetClass;

  @ApiPropertyOptional({
    enum: Market,
    description: 'Filter by market',
  })
  @IsOptional()
  @IsEnum(Market)
  market?: Market;

  @ApiPropertyOptional({
    enum: EntityStatus,
    description: 'Filter by status',
  })
  @IsOptional()
  @IsEnum(EntityStatus)
  status?: EntityStatus;

  @ApiPropertyOptional({
    example: 'AAPL',
    description: 'Search by ticker, name, or shortName',
  })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({
    example: 'csv',
    description: 'Export format (csv or json)',
    enum: ['csv', 'json'],
  })
  @IsOptional()
  @IsIn(['csv', 'json'])
  format?: ExportFormat;
}
