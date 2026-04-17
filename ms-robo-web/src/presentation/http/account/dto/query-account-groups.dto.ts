import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString } from 'class-validator';
import { PaginationQueryDto } from '@shared/dto';

export class QueryAccountGroupsDto extends PaginationQueryDto {
  @ApiPropertyOptional({
    example: 'cash',
    description: 'Filter by category',
  })
  @IsOptional()
  @IsString()
  category?: string;

  @ApiPropertyOptional({
    example: 'internal',
    description: 'Filter by trade source',
  })
  @IsOptional()
  @IsString()
  tradeSource?: string;
}
