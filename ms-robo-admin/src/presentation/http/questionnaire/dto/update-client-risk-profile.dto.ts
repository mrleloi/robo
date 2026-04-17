import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsString, MinLength } from 'class-validator';

enum RiskProfileTypeDto {
  AGGRESSIVE = 'AGGRESSIVE',
  BALANCED = 'BALANCED',
  CONSERVATIVE = 'CONSERVATIVE',
}

export class UpdateClientRiskProfileDto {
  @ApiProperty({
    enum: RiskProfileTypeDto,
    example: 'BALANCED',
    description: 'The new risk profile type',
  })
  @IsEnum(RiskProfileTypeDto, {
    message:
      'newRiskProfileType must be one of: AGGRESSIVE, BALANCED, CONSERVATIVE',
  })
  newRiskProfileType: RiskProfileTypeDto;

  @ApiProperty({
    example: 'Client requested change after review meeting',
    description: 'Reason for the risk profile override',
  })
  @IsString()
  @MinLength(1, { message: 'Reason is required' })
  reason: string;
}
