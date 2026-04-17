import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional } from 'class-validator';

export class BulkImportInstrumentsDto {
  @ApiPropertyOptional({
    enum: ['create', 'upsert'],
    default: 'create',
    description:
      'Import mode. "create" adds new instruments only, "upsert" updates existing instruments by ticker/isin',
  })
  @IsOptional()
  @IsIn(['create', 'upsert'])
  mode?: 'create' | 'upsert' = 'create';
}

export class BulkImportErrorDto {
  @ApiProperty({ example: 1, description: 'Row number in the import file' })
  row: number;

  @ApiPropertyOptional({
    example: 'shortName',
    description: 'Field that caused the error',
  })
  field?: string;

  @ApiProperty({
    example: 'shortName is required',
    description: 'Error message',
  })
  message: string;
}

export class BulkImportResultDto {
  @ApiProperty({
    example: 100,
    description: 'Total number of rows in the import file',
  })
  total: number;

  @ApiProperty({
    example: 95,
    description: 'Number of instruments successfully created',
  })
  created: number;

  @ApiProperty({
    example: 3,
    description: 'Number of instruments successfully updated (upsert mode)',
  })
  updated: number;

  @ApiProperty({
    example: 2,
    description: 'Number of rows that failed to import',
  })
  failed: number;

  @ApiProperty({
    type: [BulkImportErrorDto],
    description: 'List of errors encountered during import',
  })
  errors: BulkImportErrorDto[];
}
