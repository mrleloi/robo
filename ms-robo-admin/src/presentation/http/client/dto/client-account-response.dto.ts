import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { EntityStatus, RiskLevel } from '@persistence/entities';

export class PortfolioBasicDto {
  @ApiProperty({ example: 'PTF-00000001' })
  id: string;

  @ApiPropertyOptional({ example: 'Growth Portfolio' })
  name: string | null;

  @ApiProperty({ example: 'medium', enum: RiskLevel })
  riskLevel: RiskLevel;
}

export class ClientAccountResponseDto {
  @ApiProperty({ example: 'ACC-00000001' })
  id: string;

  @ApiPropertyOptional({ example: 'My Investment Account' })
  name: string | null;

  @ApiProperty({ example: 'active', enum: EntityStatus })
  status: EntityStatus;

  @ApiPropertyOptional({ type: () => PortfolioBasicDto })
  portfolio: PortfolioBasicDto | null;
}

export class ClientAccountsResponseDto {
  @ApiProperty({ type: () => [ClientAccountResponseDto] })
  data: ClientAccountResponseDto[];
}
