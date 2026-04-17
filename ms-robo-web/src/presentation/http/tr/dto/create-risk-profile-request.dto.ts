import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsArray, IsNotEmpty, IsString, ValidateNested } from 'class-validator';

export class TrAnswerDto {
  @ApiProperty({ description: 'Question ID' })
  @IsString()
  @IsNotEmpty()
  questionId: string;

  @ApiProperty({ description: 'Answer value' })
  @IsString()
  @IsNotEmpty()
  answer: string;
}

export class CreateRiskProfileRequestDto {
  @ApiProperty({ description: 'Target client user ID' })
  @IsString()
  @IsNotEmpty()
  targetUserId: string;

  @ApiProperty({
    description: 'Questionnaire answers',
    type: [TrAnswerDto],
  })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => TrAnswerDto)
  answers: TrAnswerDto[];
}

export class CreateRiskProfileRequestResponseDto {
  @ApiProperty() requestId: string;
  @ApiProperty() submissionId: string;
  @ApiProperty() targetUserId: string;
  @ApiProperty() suggestedRiskLevel: string;
  @ApiProperty() riskProfileType: string;
  @ApiProperty() status: string;
}
