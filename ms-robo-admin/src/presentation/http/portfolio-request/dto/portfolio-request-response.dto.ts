import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import type {
  AccountRequestEntity,
  PortfolioAssignmentDetails,
} from '@persistence/entities/account/account-request.entity';

export class RiskProfileResponseDto {
  @ApiProperty({ example: 'BALANCED' })
  type: string;

  @ApiProperty({ example: 35 })
  score: number;

  @ApiProperty({ example: false })
  isOverridden: boolean;
}

export class PortfolioDetailsResponseDto {
  @ApiProperty({ example: 'assignment' })
  requestType: string;

  @ApiProperty({ example: 'user' })
  initiatedBy: string;

  @ApiPropertyOptional({ example: 'USR-00000001' })
  targetUserId?: string;

  @ApiPropertyOptional({ example: '550e8400-e29b-41d4-a716-446655440001' })
  submissionId?: string;

  @ApiPropertyOptional({ example: '550e8400-e29b-41d4-a716-446655440002' })
  currentPortfolioId?: string | null;

  @ApiPropertyOptional({ example: 'medium' })
  currentRiskLevel?: string | null;

  @ApiProperty({ example: '550e8400-e29b-41d4-a716-446655440003' })
  suggestedPortfolioId: string;

  @ApiProperty({ example: 'low' })
  suggestedRiskLevel: string;

  @ApiProperty({ type: () => RiskProfileResponseDto })
  riskProfile: RiskProfileResponseDto;

  @ApiPropertyOptional({ example: 'Risk profile changed significantly' })
  reason?: string;

  @ApiPropertyOptional({ example: '2024-01-15T10:30:00Z' })
  userConfirmedAt?: string;
}

export class PortfolioRequestResponseDto {
  @ApiProperty({ example: '550e8400-e29b-41d4-a716-446655440000' })
  id: string;

  @ApiProperty({ example: '550e8400-e29b-41d4-a716-446655440001' })
  accountId: string;

  @ApiPropertyOptional({ example: 'USR-00000001' })
  requesterId?: string;

  @ApiProperty({ example: 'portfolio_assignment' })
  requestType: string;

  @ApiProperty({ example: '2024-01-15T10:00:00Z' })
  requestDate: Date;

  @ApiProperty({ example: 'pending_approval' })
  status: string;

  @ApiProperty({ type: () => PortfolioDetailsResponseDto })
  details: PortfolioDetailsResponseDto;

  @ApiPropertyOptional({ example: 'USR-00000002' })
  approverId?: string | null;

  @ApiPropertyOptional({ example: '2024-01-15T11:00:00Z' })
  approvedAt?: Date | null;

  @ApiPropertyOptional({ example: 'Risk level mismatch' })
  rejectionReason?: string | null;

  @ApiPropertyOptional({ example: '2024-01-15T12:00:00Z' })
  processedAt?: Date | null;

  @ApiProperty({ example: '2024-01-15T10:00:00Z' })
  createdAt: Date;

  @ApiProperty({ example: '2024-01-15T10:00:00Z' })
  updatedAt: Date;

  static fromEntity(entity: AccountRequestEntity): PortfolioRequestResponseDto {
    const dto = new PortfolioRequestResponseDto();
    const details = entity.details as PortfolioAssignmentDetails;

    dto.id = entity.id;
    dto.accountId = entity.accountId;
    dto.requesterId = entity.requesterId ?? undefined;
    dto.requestType = entity.requestType;
    dto.requestDate = entity.requestDate;
    dto.status = entity.status;
    dto.approverId = entity.approverId;
    dto.approvedAt = entity.approvedAt ?? undefined;
    dto.rejectionReason = entity.rejectionReason ?? undefined;
    dto.processedAt = entity.processedAt ?? undefined;
    dto.createdAt = entity.createdAt;
    dto.updatedAt = entity.updatedAt ?? entity.createdAt;

    if (details) {
      dto.details = {
        requestType: details.requestType,
        initiatedBy: details.initiatedBy,
        targetUserId: details.targetUserId,
        submissionId: details.submissionId,
        currentPortfolioId: details.currentPortfolioId,
        currentRiskLevel: details.currentRiskLevel,
        suggestedPortfolioId: details.suggestedPortfolioId,
        suggestedRiskLevel: details.suggestedRiskLevel,
        riskProfile: {
          type: details.riskProfile.type,
          score: details.riskProfile.score,
          isOverridden: details.riskProfile.isOverridden,
        },
        reason: details.reason,
        userConfirmedAt: details.userConfirmedAt,
      };
    }

    return dto;
  }
}

export class PaginatedPortfolioRequestResponseDto {
  @ApiProperty({ type: () => [PortfolioRequestResponseDto] })
  data: PortfolioRequestResponseDto[];

  @ApiProperty({ example: 100 })
  total: number;

  @ApiProperty({ example: 1 })
  page: number;

  @ApiProperty({ example: 20 })
  limit: number;

  @ApiProperty({ example: 5 })
  totalPages: number;
}
