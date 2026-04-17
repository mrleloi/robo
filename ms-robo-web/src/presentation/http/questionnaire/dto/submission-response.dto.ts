import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import type { QuestionSubmissionEntity } from '@persistence/entities/questionnaire/question-submission.entity';
import type { RiskProfile } from '@core/domain/questionnaire/value-objects/risk-profile.vo';
import type { PortfolioEntity } from '@persistence/entities/portfolio/portfolio.entity';
import type { AccountRequestEntity } from '@persistence/entities/account/account-request.entity';

export class RiskProfileDto {
  @ApiProperty({ example: 'BALANCED' })
  type: string;

  @ApiProperty({ example: 'Balanced' })
  name: string;

  @ApiProperty({ example: 35 })
  score: number;

  @ApiProperty({ example: false })
  isOverridden: boolean;

  @ApiProperty({
    example:
      'A Balanced Investor seeks a mixture of capital growth and regular income...',
  })
  description: string;
}

export class SubmissionAnswerDto {
  @ApiProperty({ example: '550e8400-e29b-41d4-a716-446655440000' })
  questionId: string;

  @ApiPropertyOptional({ example: 'Investment Objectives' })
  questionName?: string;

  @ApiProperty({ example: 'capital_growth' })
  answer: string;
}

export class PortfolioSummaryDto {
  @ApiProperty({ example: 'PTF-00000001' })
  id: string;

  @ApiPropertyOptional({ example: 'Portfolio - SUB-00000001' })
  name?: string;

  @ApiProperty({ example: 'MEDIUM' })
  riskLevel: string;

  @ApiProperty({
    example: 'draft',
    enum: ['draft', 'active', 'rebalancing', 'closed'],
  })
  status: string;

  @ApiProperty({ example: true })
  isPrimary: boolean;
}

export class PortfolioRequestSummaryDto {
  @ApiProperty({ example: 'REQ-00000001' })
  id: string;

  @ApiProperty({ example: 'PENDING_APPROVAL' })
  status: string;

  @ApiProperty({ example: 'PORTFOLIO_ASSIGNMENT' })
  requestType: string;
}

export class SubmissionResponseDto {
  @ApiProperty({ example: '550e8400-e29b-41d4-a716-446655440000' })
  id: string;

  @ApiProperty({ example: 'USR-00000001' })
  userId: string;

  @ApiProperty({ example: 'RISK_PROFILE' })
  questionGoal: string;

  @ApiProperty({ example: '2024-01-15T10:30:00.000Z' })
  answerDate: Date;

  @ApiPropertyOptional({ type: () => RiskProfileDto })
  riskProfile?: RiskProfileDto | null;

  @ApiPropertyOptional({ type: () => [SubmissionAnswerDto] })
  answers?: SubmissionAnswerDto[];

  @ApiPropertyOptional({ type: () => PortfolioSummaryDto })
  portfolio?: PortfolioSummaryDto;

  @ApiPropertyOptional({ type: () => PortfolioRequestSummaryDto })
  portfolioRequest?: PortfolioRequestSummaryDto;

  @ApiProperty({ example: '2024-01-15T10:30:00.000Z' })
  createdAt: Date;

  static fromEntity(
    entity: QuestionSubmissionEntity,
    riskProfile?: RiskProfile | null,
    portfolio?: PortfolioEntity,
    portfolioRequest?: AccountRequestEntity,
  ): SubmissionResponseDto {
    const dto: SubmissionResponseDto = {
      id: entity.id,
      userId: entity.userId,
      questionGoal: entity.questionGoal,
      answerDate: entity.answerDate,
      createdAt: entity.createdAt,
    };

    if (riskProfile) {
      dto.riskProfile = {
        type: riskProfile.type,
        name: riskProfile.name,
        score: riskProfile.score,
        isOverridden: riskProfile.isOverridden,
        description: riskProfile.description,
      };
    }

    // Include answers if they were loaded
    if (entity.answers && entity.answers.length > 0) {
      dto.answers = entity.answers.map((a) => ({
        questionId: a.questionId,
        questionName: a.question?.name ?? undefined,
        answer: a.answer,
      }));
    }

    // Include portfolio if created
    if (portfolio) {
      dto.portfolio = {
        id: portfolio.id,
        name: portfolio.name ?? undefined,
        riskLevel: portfolio.riskLevel,
        status: portfolio.status,
        isPrimary: portfolio.isPrimary,
      };
    }

    // Include portfolio request if created
    if (portfolioRequest) {
      dto.portfolioRequest = {
        id: portfolioRequest.id,
        status: portfolioRequest.status,
        requestType: portfolioRequest.requestType,
      };
    }

    return dto;
  }
}
