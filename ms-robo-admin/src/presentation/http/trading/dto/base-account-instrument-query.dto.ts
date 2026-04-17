import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString } from 'class-validator';
import { BasePaginationQueryDto } from '@shared/dto';

export class BaseAccountInstrumentQueryDto extends BasePaginationQueryDto {
  @ApiPropertyOptional({
    description: 'Filter by account ID',
    example: 'ACC-00000001',
  })
  @IsOptional()
  @IsString()
  accountId?: string;

  @ApiPropertyOptional({
    description: 'Filter by instrument ID',
    example: 'INS-00000001',
  })
  @IsOptional()
  @IsString()
  instrumentId?: string;
}
