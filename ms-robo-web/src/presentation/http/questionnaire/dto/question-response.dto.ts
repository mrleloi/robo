import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import type { QuestionEntity } from '@persistence/entities/questionnaire/question.entity';

export class AnswerOptionDto {
  @ApiProperty({ example: 'A' })
  label: string;

  @ApiProperty({ example: 'capital_growth' })
  value: string;

  @ApiPropertyOptional({ example: 1 })
  score?: number;
}

export class QuestionResponseDto {
  @ApiProperty({ example: '550e8400-e29b-41d4-a716-446655440000' })
  id: string;

  @ApiProperty({ example: 'Investment Objectives' })
  name: string;

  @ApiProperty({ example: 'Investment Objectives' })
  displayName: string;

  @ApiPropertyOptional({
    example:
      'Which of the following best describes your investment objectives?',
  })
  description?: string | null;

  @ApiProperty({ example: 'PROFILE' })
  page: string;

  @ApiProperty({ example: 1 })
  sequence: number;

  @ApiPropertyOptional({ example: '1' })
  questionNum?: string | null;

  @ApiProperty({
    example:
      'Which of the following best describes your investment objectives?',
  })
  questionDetail: string;

  @ApiProperty({ example: 'SINGLE' })
  answerType: string;

  @ApiPropertyOptional({ type: [AnswerOptionDto] })
  answerOptions?: AnswerOptionDto[] | null;

  static fromEntity(entity: QuestionEntity): QuestionResponseDto {
    return {
      id: entity.id,
      name: entity.name ?? '',
      displayName: entity.displayName ?? '',
      description: entity.description,
      page: entity.page ?? '',
      sequence: entity.sequence ?? 0,
      questionNum: entity.questionNum,
      questionDetail: entity.questionDetail ?? '',
      answerType: entity.answerType ?? 'TEXT',
      answerOptions: entity.answerOptions,
    };
  }
}
