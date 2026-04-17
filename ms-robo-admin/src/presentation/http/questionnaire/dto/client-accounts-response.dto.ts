import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import type { GetClientAccountsResult } from '@core/application/questionnaire/queries/get-client-accounts/get-client-accounts.result';

class ClientAccountPortfolioDto {
  @ApiProperty({ example: 'PTF-00000005' })
  id: string;

  @ApiPropertyOptional({ example: 'Portfolio - SUB-00000001' })
  name: string | null;

  @ApiProperty({ example: 'low' })
  riskLevel: string;
}

class ClientAccountRiskProfileDto {
  @ApiProperty({ example: 'SUB-00000001' })
  submissionId: string;

  @ApiProperty({ example: 'CONSERVATIVE' })
  riskProfileType: string;

  @ApiPropertyOptional({ example: 4 })
  score: number | null;

  @ApiProperty({ example: false })
  isOverridden: boolean;
}

class ClientAccountItemDto {
  @ApiProperty({ example: 'ACC-00000001' })
  accountId: string;

  @ApiPropertyOptional({ example: 'Primary Account' })
  accountName: string | null;

  @ApiPropertyOptional({ type: () => ClientAccountPortfolioDto })
  portfolio: ClientAccountPortfolioDto | null;

  @ApiPropertyOptional({ type: () => ClientAccountRiskProfileDto })
  riskProfile: ClientAccountRiskProfileDto | null;

  @ApiProperty({ example: false })
  hasPendingRequest: boolean;
}

export class ClientAccountsResponseDto {
  @ApiProperty({ type: () => [ClientAccountItemDto] })
  accounts: ClientAccountItemDto[];

  static fromResult(
    result: GetClientAccountsResult,
  ): ClientAccountsResponseDto {
    return {
      accounts: result.accounts.map((a) => ({
        accountId: a.accountId,
        accountName: a.accountName,
        portfolio: a.portfolio,
        riskProfile: a.riskProfile,
        hasPendingRequest: a.hasPendingRequest,
      })),
    };
  }
}
