import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional } from 'class-validator';

export class BulkImportUsersDto {
  @ApiPropertyOptional({
    enum: ['create', 'upsert'],
    default: 'create',
    description:
      'Import mode. "create" adds new users only, ' +
      '"upsert" updates existing users by username',
  })
  @IsOptional()
  @IsIn(['create', 'upsert'])
  mode?: 'create' | 'upsert' = 'create';
}

export class BulkImportUserErrorDto {
  @ApiProperty({
    example: 1,
    description: 'Row number in the import file',
  })
  row: number;

  @ApiPropertyOptional({
    example: 'username',
    description: 'Field that caused the error',
  })
  field?: string;

  @ApiProperty({
    example: 'username is required',
    description: 'Error message',
  })
  message: string;
}

export class BulkImportUsersResultDto {
  @ApiProperty({
    example: 100,
    description: 'Total number of rows in the import file',
  })
  total: number;

  @ApiProperty({
    example: 95,
    description: 'Number of users successfully created',
  })
  created: number;

  @ApiProperty({
    example: 3,
    description: 'Number of users successfully updated (upsert mode)',
  })
  updated: number;

  @ApiProperty({
    example: 2,
    description: 'Number of rows that failed to import',
  })
  failed: number;

  @ApiProperty({
    type: [BulkImportUserErrorDto],
    description: 'List of errors encountered during import',
  })
  errors: BulkImportUserErrorDto[];
}
