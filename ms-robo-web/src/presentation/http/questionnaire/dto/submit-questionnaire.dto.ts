import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsNotEmpty,
  IsString,
  IsArray,
  ValidateNested,
  IsOptional,
  IsEnum,
  IsNumber,
  IsInt,
  Min,
  Max,
  ValidateIf,
} from 'class-validator';
import { Type } from 'class-transformer';
import {
  InvestmentPurpose,
  GoalWithdrawalMethod,
} from '@persistence/entities/enums/goal.enum';

export class AnswerDto {
  @ApiProperty({
    example: 'QST-00000001',
    description: 'The question ID',
  })
  @IsNotEmpty()
  @IsString()
  questionId: string;

  @ApiProperty({ example: 'capital_growth', description: 'The answer value' })
  @IsNotEmpty()
  @IsString()
  answer: string;
}

/**
 * Goal setup DTO for investment goal configuration (FR-2.x)
 */
export class GoalSetupDto {
  @ApiProperty({
    example: 'Retirement 2045',
    description: 'Goal name',
  })
  @IsNotEmpty()
  @IsString()
  name: string;

  @ApiProperty({
    enum: InvestmentPurpose,
    example: InvestmentPurpose.RETIREMENT,
    description:
      'Investment purpose (education, retirement, build_wealth, retirement_income)',
  })
  @IsNotEmpty()
  @IsEnum(InvestmentPurpose)
  investmentPurpose: InvestmentPurpose;

  @ApiProperty({
    example: 500000,
    description: 'Target amount in dollars',
  })
  @IsNotEmpty()
  @IsNumber()
  @Min(0)
  targetAmount: number;

  @ApiProperty({
    example: 2045,
    description: 'Target year to reach the goal',
  })
  @IsNotEmpty()
  @IsInt()
  @Min(2024)
  @Max(2100)
  targetYear: number;

  @ApiPropertyOptional({
    example: 10000,
    description: 'Initial top-up amount (optional)',
  })
  @IsOptional()
  @IsNumber()
  @Min(0)
  topUpAmount?: number;

  @ApiPropertyOptional({
    example: 12000,
    description: 'Annual contribution amount (optional)',
  })
  @IsOptional()
  @IsNumber()
  @Min(0)
  annualContribution?: number;

  @ApiPropertyOptional({
    example: 2040,
    description: 'Year until which contributions will be made (optional)',
  })
  @IsOptional()
  @IsInt()
  @Min(2024)
  @Max(2100)
  contributionUntilYear?: number;

  @ApiProperty({
    enum: GoalWithdrawalMethod,
    example: GoalWithdrawalMethod.LUMP_SUM,
    description: 'How the goal will be withdrawn: lump_sum or period',
  })
  @IsNotEmpty()
  @IsEnum(GoalWithdrawalMethod)
  withdrawalMethod: GoalWithdrawalMethod;

  @ApiPropertyOptional({
    example: 10,
    description:
      'Number of years for periodic withdrawal (required if withdrawalMethod = period)',
  })
  @ValidateIf((o) => o.withdrawalMethod === GoalWithdrawalMethod.PERIOD)
  @IsNotEmpty({
    message:
      'withdrawalPeriodYears is required when withdrawalMethod is PERIOD',
  })
  @IsInt()
  @Min(1)
  @Max(50)
  withdrawalPeriodYears?: number;
}

export class SubmitQuestionnaireDto {
  @ApiProperty({
    type: [AnswerDto],
    description: 'Array of question answers',
  })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => AnswerDto)
  answers: AnswerDto[];

  @ApiPropertyOptional({
    type: GoalSetupDto,
    description: 'Goal setup data (required for RISK_PROFILE questionnaire)',
  })
  @IsOptional()
  @ValidateNested()
  @Type(() => GoalSetupDto)
  goalSetup?: GoalSetupDto;
}
