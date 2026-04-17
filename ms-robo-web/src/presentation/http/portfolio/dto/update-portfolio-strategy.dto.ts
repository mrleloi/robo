import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsNotEmpty } from 'class-validator';
import { RiskLevel } from '@persistence/entities/enums/holdings.enum';

export class UpdatePortfolioStrategyDto {
  @ApiProperty({
    description: 'New risk level for the portfolio strategy',
    enum: RiskLevel,
    example: RiskLevel.MEDIUM,
  })
  @IsNotEmpty()
  @IsEnum(RiskLevel)
  riskLevel: RiskLevel;
}
