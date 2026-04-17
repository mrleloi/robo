import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';

export class CreateAccountGroupDto {
  @ApiProperty({
    example: 'Premium Cash Account',
    description: 'Name of the account group',
  })
  @IsNotEmpty()
  @IsString()
  @MaxLength(200)
  name: string;

  @ApiProperty({
    example: 'Cash',
    description: 'Category of the account group (e.g., Cash, Margin, Managed)',
  })
  @IsNotEmpty()
  @IsString()
  @MaxLength(20)
  category: string;

  @ApiProperty({
    example: 'UTrade',
    description: 'Trade source identifier',
  })
  @IsNotEmpty()
  @IsString()
  @MaxLength(20)
  tradeSource: string;
}
