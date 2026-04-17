import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsOptional, Max, Min } from 'class-validator';

export class ValuationHistoryQueryDto {
  @ApiPropertyOptional({
    description: 'Number of months of history',
    default: 12,
  })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(60)
  @Type(() => Number)
  months?: number = 12;
}

export class ValuationPointDto {
  @ApiProperty({ description: 'Snapshot date (YYYY-MM-DD)' })
  date: string;

  @ApiProperty({ description: 'Total portfolio value on that date' })
  totalValue: number;
}

export class ValuationHistoryResponseDto {
  @ApiProperty({ description: 'Account ID' })
  accountId: string;

  @ApiProperty({
    description: 'Valuation data points',
    type: [ValuationPointDto],
  })
  data: ValuationPointDto[];

  @ApiProperty({ description: 'Base currency' })
  currency: string;
}
