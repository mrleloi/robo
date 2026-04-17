import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsNotEmpty,
  IsString,
  IsNumber,
  IsPositive,
  IsEnum,
  IsOptional,
  MaxLength,
  MinLength,
} from 'class-validator';
import { WithdrawalMethod } from '@persistence/entities/enums';

export class CreateFundWithdrawalDto {
  @ApiProperty({
    description: 'Account ID to withdraw from',
    example: 'ACC-00000001',
  })
  @IsString()
  @IsNotEmpty()
  accountId: string;

  @ApiProperty({
    description: 'Withdrawal amount',
    example: 1000.5,
  })
  @IsNumber({ maxDecimalPlaces: 2 })
  @IsPositive()
  amount: number;

  @ApiProperty({
    description: 'Currency code (ISO 4217)',
    example: 'USD',
  })
  @IsString()
  @MinLength(3)
  @MaxLength(3)
  currency: string;

  @ApiProperty({
    description: 'Bank account number',
    example: '1234567890',
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(30)
  bankAccountNumber: string;

  @ApiProperty({
    description: 'Bank name',
    example: 'United Overseas Bank',
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  bankName: string;

  @ApiProperty({
    description: 'Bank code (e.g., SWIFT)',
    example: 'UOVBSGSG',
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(20)
  bankCode: string;

  @ApiProperty({
    description: 'Beneficiary name',
    example: 'John Doe',
  })
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  beneficiaryName: string;

  @ApiProperty({
    description: 'Withdrawal method',
    enum: WithdrawalMethod,
    example: WithdrawalMethod.BANK_TRANSFER,
  })
  @IsEnum(WithdrawalMethod)
  withdrawalMethod: WithdrawalMethod;

  @ApiPropertyOptional({
    description: 'Purpose of withdrawal',
    example: 'Personal expenses',
  })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  purpose?: string;
}
