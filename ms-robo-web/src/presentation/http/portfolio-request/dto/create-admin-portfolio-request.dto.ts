import { ApiProperty } from '@nestjs/swagger';
import {
  IsNotEmpty,
  IsString,
  IsArray,
  ValidateNested,
  ArrayMinSize,
} from 'class-validator';
import { Type } from 'class-transformer';

/**
 * DTO for a single answer in the questionnaire
 */
export class AnswerDto {
  @ApiProperty({
    description: 'The question ID',
    example: 'QUE-00000001',
  })
  @IsString()
  @IsNotEmpty()
  questionId: string;

  @ApiProperty({
    description: 'The answer value',
    example: 'yes',
  })
  @IsString()
  @IsNotEmpty()
  answer: string;
}

/**
 * DTO for creating an admin-initiated portfolio change request
 */
export class CreateAdminPortfolioRequestDto {
  @ApiProperty({
    description: 'Target user ID whose portfolio will be changed',
    example: '123',
  })
  @IsString()
  @IsNotEmpty()
  targetUserId: string;

  @ApiProperty({
    description: 'The account ID for portfolio change',
    example: 'ACC-00000001',
  })
  @IsString()
  @IsNotEmpty()
  accountId: string;

  @ApiProperty({
    description:
      'The current portfolio ID of the user (used to find submission)',
    example: 'PFL-00000001',
  })
  @IsString()
  @IsNotEmpty()
  portfolioId: string;

  @ApiProperty({
    description: 'The suggested portfolio ID to assign',
    example: 'PFL-00000002',
  })
  @IsString()
  @IsNotEmpty()
  suggestedPortfolioId: string;

  @ApiProperty({
    description: 'Reason for the portfolio change request',
    example: 'User risk profile has changed significantly',
  })
  @IsString()
  @IsNotEmpty()
  reason: string;

  @ApiProperty({
    description: 'New answers for the questionnaire',
    type: [AnswerDto],
    example: [
      { questionId: 'QUE-00000001', answer: 'yes' },
      { questionId: 'QUE-00000002', answer: 'high' },
    ],
  })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => AnswerDto)
  @ArrayMinSize(1)
  answers: AnswerDto[];
}
