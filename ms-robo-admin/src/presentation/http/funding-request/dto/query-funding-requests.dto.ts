import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, IsEnum, IsDateString } from 'class-validator';
import { AccountRequestStatus } from '@persistence/entities/enums';
import { BasePaginationQueryDto } from '@shared/dto/base-pagination-query.dto';

export class QueryFundingRequestsDto extends BasePaginationQueryDto {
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

  @ApiPropertyOptional({
    description: 'Filter from date (ISO format)',
    example: '2024-01-01',
  })
  @IsOptional()
  @IsDateString()
  fromDate?: string;

  @ApiPropertyOptional({
    description: 'Filter to date (ISO format)',
    example: '2024-12-31',
  })
  @IsOptional()
  @IsDateString()
  toDate?: string;
}
