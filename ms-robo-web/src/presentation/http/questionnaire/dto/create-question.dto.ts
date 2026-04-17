import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsNotEmpty,
  IsOptional,
  IsString,
  IsNumber,
  IsArray,
  ValidateNested,
  MaxLength,
} from 'class-validator';
import { Type } from 'class-transformer';

export class CreateAnswerOptionDto {
  @ApiProperty({ example: 'A' })
  @IsNotEmpty()
  @IsString()
  @MaxLength(20)
  label: string;

  @ApiProperty({ example: 'capital_growth' })
  @IsNotEmpty()
  @IsString()
  @MaxLength(100)
  value: string;

  @ApiPropertyOptional({ example: 1 })
  @IsOptional()
  @IsNumber()
  score?: number;
}

export class CreateQuestionDto {
  @ApiProperty({ example: 'CMP-00000001' })
  @IsNotEmpty()
  @IsString()
  companyId: string;

  @ApiProperty({ example: 'Investment Objectives' })
  @IsNotEmpty()
  @IsString()
  @MaxLength(255)
  name: string;

  @ApiProperty({ example: 'Investment Objectives' })
  @IsNotEmpty()
  @IsString()
  @MaxLength(255)
  displayName: string;

  @ApiPropertyOptional({
    example:
      'Which of the following best describes your investment objectives?',
  })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;

  @ApiProperty({ example: 'PROFILE' })
  @IsNotEmpty()
  @IsString()
  @MaxLength(20)
  page: string;

  @ApiProperty({ example: 1 })
  @IsNotEmpty()
  @IsNumber()
  sequence: number;

  @ApiPropertyOptional({ example: '1' })
  @IsOptional()
  @IsString()
  @MaxLength(5)
  questionNum?: string;

  @ApiProperty({
    example:
      'Which of the following best describes your investment objectives?',
  })
  @IsNotEmpty()
  @IsString()
  questionDetail: string;

  @ApiProperty({
    example: 'SINGLE',
    enum: ['SINGLE', 'MULTI', 'TEXT', 'NUMBER', 'DATE', 'BOOLEAN'],
  })
  @IsNotEmpty()
  @IsString()
  answerType: string;

  @ApiPropertyOptional({ type: [CreateAnswerOptionDto] })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateAnswerOptionDto)
  answerOptions?: CreateAnswerOptionDto[];

  @ApiPropertyOptional({
    example: 'QST-00000001',
    description: 'Parent question ID',
  })
  @IsOptional()
  @IsString()
  parentId?: string;
}
