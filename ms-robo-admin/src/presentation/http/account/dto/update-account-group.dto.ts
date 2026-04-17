import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, MaxLength } from 'class-validator';

export class UpdateAccountGroupDto {
  @ApiPropertyOptional({
    example: 'Premium Cash Account',
    description: 'Name of the account group',
  })
  @IsOptional()
  @IsString()
  @MaxLength(200)
  name?: string;

  @ApiPropertyOptional({
    example: 'Cash',
    description: 'Category of the account group (e.g., Cash, Margin, Managed)',
  })
  @IsOptional()
  @IsString()
  @MaxLength(20)
  category?: string;

  @ApiPropertyOptional({
    example: 'UTrade',
    description: 'Trade source identifier',
  })
  @IsOptional()
  @IsString()
  @MaxLength(20)
  tradeSource?: string;
}
