import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import type { ClientRiskProfileResult } from '@core/application/questionnaire/queries/get-client-risk-profile/get-client-risk-profile.result';

export class ClientRiskProfileAnswerDto {
  @ApiProperty({ example: '550e8400-e29b-41d4-a716-446655440000' })
  questionId: string;

  @ApiPropertyOptional({ example: 'Investment Objectives' })
  questionName?: string;

  @ApiProperty({ example: 'capital_growth' })
  answer: string;
}

export class ClientRiskProfilePortfolioDto {
  @ApiProperty({ example: 'PTF-00000001' })
  id: string;

  @ApiPropertyOptional({ example: 'Portfolio - SUB-00000001' })
  name?: string;

  @ApiProperty({ example: 'medium' })
  riskLevel: string;
}

export class ClientRiskProfileResponseDto {
  @ApiProperty({ example: 'SUB-00000001' })
  submissionId: string;

  @ApiProperty({ example: 'USR-00000001' })
  userId: string;

  @ApiProperty({ example: 'BALANCED' })
  riskProfileType: string;

  @ApiProperty({ example: 'medium' })
  riskLevel: string;

  @ApiPropertyOptional({ example: 35 })
  score: number | null;

  @ApiProperty({ example: false })
  isOverridden: boolean;

  @ApiProperty({ example: '2024-01-15T10:30:00.000Z' })
  answerDate: Date;

  @ApiPropertyOptional({
    type: () => [ClientRiskProfileAnswerDto],
  })
  answers?: ClientRiskProfileAnswerDto[];

  @ApiPropertyOptional({
    type: () => ClientRiskProfilePortfolioDto,
  })
  portfolio?: ClientRiskProfilePortfolioDto | null;

  @ApiPropertyOptional({ example: 'ACC-00000001' })
  accountId: string | null;

  @ApiPropertyOptional({ example: 'PTF-00000001' })
  portfolioId: string | null;

  @ApiPropertyOptional({
    type: () => [ClientRiskProfileAnswerDto],
    description: 'Submission answers for portfolio request payload',
  })
  submissionAnswers?: ClientRiskProfileAnswerDto[];

  static fromResult(
    result: ClientRiskProfileResult,
  ): ClientRiskProfileResponseDto {
    return {
      submissionId: result.submissionId,
      userId: result.userId,
      riskProfileType: result.riskProfileType,
      riskLevel: result.riskLevel,
      score: result.score,
      isOverridden: result.isOverridden,
      answerDate: result.answerDate,
      answers: result.answers,
      portfolio: result.portfolio,
      accountId: result.accountId,
      portfolioId: result.portfolioId,
      submissionAnswers: result.answers,
    };
  }
}

export class UpdateClientRiskProfileResponseDto {
  @ApiProperty({ example: 'SUB-00000001' })
  submissionId: string;

  @ApiProperty({ example: 'USR-00000001' })
  userId: string;

  @ApiProperty({ example: 'BALANCED' })
  riskProfileType: string;

  @ApiProperty({ example: 'medium' })
  riskLevel: string;

  @ApiProperty({ example: true })
  isOverridden: boolean;

  @ApiPropertyOptional({ example: 'PTF-00000001' })
  portfolioId: string | null;
}
