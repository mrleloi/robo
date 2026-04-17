import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, MaxLength } from 'class-validator';

export class UpdateAccountDto {
  @ApiPropertyOptional({
    example: 'My Investment Account',
    description: 'Name of the account',
    maxLength: 255,
  })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  name?: string;

  @ApiPropertyOptional({
    example: '1234567890',
    description: 'Bank account number',
    maxLength: 30,
  })
  @IsOptional()
  @IsString()
  @MaxLength(30)
  bankAccountNumber?: string;

  @ApiPropertyOptional({
    example: 'United Overseas Bank',
    description: 'Bank name',
    maxLength: 100,
  })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  bankName?: string;

  @ApiPropertyOptional({
    example: 'UOVBSGSG',
    description: 'Bank code (e.g., SWIFT)',
    maxLength: 20,
  })
  @IsOptional()
  @IsString()
  @MaxLength(20)
  bankCode?: string;

  @ApiPropertyOptional({
    example: 'John Doe',
    description: 'Beneficiary name',
    maxLength: 100,
  })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  beneficiaryName?: string;
}
