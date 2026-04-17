import { ApiProperty } from '@nestjs/swagger';
import { IsIn, IsNotEmpty, IsString } from 'class-validator';

export class CreateStrategyChangeRequestDto {
  @ApiProperty({ description: 'Target client user ID' })
  @IsString()
  @IsNotEmpty()
  targetUserId: string;

  @ApiProperty({ description: 'Current portfolio ID' })
  @IsString()
  @IsNotEmpty()
  currentPortfolioId: string;

  @ApiProperty({
    description: 'New risk level',
    enum: ['high', 'medium', 'low'],
  })
  @IsString()
  @IsIn(['high', 'medium', 'low'])
  newRiskLevel: 'high' | 'medium' | 'low';
}

export class CreateStrategyChangeRequestResponseDto {
  @ApiProperty() requestId: string;
  @ApiProperty() targetUserId: string;
  @ApiProperty() currentRiskLevel: string;
  @ApiProperty() suggestedRiskLevel: string;
  @ApiProperty() status: string;
}
