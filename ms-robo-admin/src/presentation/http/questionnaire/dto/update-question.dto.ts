import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
  ValidateNested,
} from 'class-validator';
import { CreateAnswerOptionDto } from './create-question.dto';

export class UpdateQuestionDto {
  @ApiPropertyOptional({ example: 'Investment Objectives' })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  name?: string;

  @ApiPropertyOptional({ example: 'Investment Objectives' })
  @IsOptional()
  @IsString()
  @MaxLength(255)
  displayName?: string;

  @ApiPropertyOptional({
    example:
      'Which of the following best describes your investment objectives?',
  })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string | null;

  @ApiPropertyOptional({ example: 'PROFILE' })
  @IsOptional()
  @IsString()
  @MaxLength(20)
  page?: string;

  @ApiPropertyOptional({ example: 1 })
  @IsOptional()
  @IsNumber()
  sequence?: number;

  @ApiPropertyOptional({ example: '1' })
  @IsOptional()
  @IsString()
  @MaxLength(5)
  questionNum?: string | null;

  @ApiPropertyOptional({
    example:
      'Which of the following best describes your investment objectives?',
  })
  @IsOptional()
  @IsString()
  questionDetail?: string;

  @ApiPropertyOptional({
    example: 'SINGLE',
    enum: ['SINGLE', 'MULTI', 'TEXT', 'NUMBER', 'DATE', 'BOOLEAN'],
  })
  @IsOptional()
  @IsString()
  answerType?: string;

  @ApiPropertyOptional({ type: [CreateAnswerOptionDto] })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => CreateAnswerOptionDto)
  answerOptions?: CreateAnswerOptionDto[] | null;

  @ApiPropertyOptional({
    example: 'QST-00000001',
    description: 'Parent question ID',
  })
  @IsOptional()
  @IsString()
  parentId?: string | null;
}
