import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsOptional, IsString, IsEnum, IsIn } from 'class-validator';
import { AssetClass, Market, EntityStatus } from '@persistence/entities';
import { PaginationQueryDto } from '@shared/dto';

export type ExportFormat = 'csv' | 'json';

const NormalizeEnum = () =>
  Transform(({ value }) =>
    typeof value === 'string' && value !== '' ? value.toLowerCase() : undefined,
  );

const EmptyToUndefined = () =>
  Transform(({ value }) => (value === '' ? undefined : value));

export class QueryInstrumentsDto extends PaginationQueryDto {
  @ApiPropertyOptional({
    enum: AssetClass,
    description: 'Filter by asset class',
  })
  @IsOptional()
  @NormalizeEnum()
  @IsEnum(AssetClass)
  assetClass?: AssetClass;

  @ApiPropertyOptional({
    enum: Market,
    description: 'Filter by market',
  })
  @IsOptional()
  @NormalizeEnum()
  @IsEnum(Market)
  market?: Market;

  @ApiPropertyOptional({
    enum: EntityStatus,
    description: 'Filter by status',
  })
  @IsOptional()
  @NormalizeEnum()
  @IsEnum(EntityStatus)
  status?: EntityStatus;

  @ApiPropertyOptional({
    example: 'AAPL',
    description: 'Search by ticker, name, or shortName',
  })
  @IsOptional()
  @EmptyToUndefined()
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
