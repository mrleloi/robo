import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsNotEmpty,
  IsNumber,
  IsPositive,
  IsString,
  Length,
} from 'class-validator';

export class CreateFundingRequestDto {
  @ApiProperty({
    description: 'Account ID to fund',
    example: 'ACC-00000001',
  })
  @IsString()
  @IsNotEmpty()
  accountId: string;

  @ApiProperty({
    description: 'Amount to fund',
    example: 10000,
  })
  @Transform(({ value }) => parseFloat(value))
  @IsNumber()
  @IsPositive()
  amount: number;

  @ApiProperty({
    description: 'Currency code (ISO 4217)',
    example: 'SGD',
    default: 'SGD',
  })
  @IsString()
  @Length(3, 3)
  currency: string = 'SGD';
}
