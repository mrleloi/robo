import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

class BasePersonDto {
  @ApiProperty()
  id: string;

  @ApiProperty({ nullable: true })
  name: string | null;

  @ApiPropertyOptional({ nullable: true })
  shortName?: string | null;

  @ApiPropertyOptional({ nullable: true })
  nric?: string | null;
}

/**
 * Agent Response DTO
 */
export class AgentResponseDto extends BasePersonDto {
  @ApiPropertyOptional({ nullable: true })
  tradeGroup?: string | null;

  @ApiProperty()
  tradeSource: string;

  @ApiProperty()
  branchId: string;
}

/**
 * Client Response DTO
 */
export class ClientResponseDto extends BasePersonDto {
  @ApiPropertyOptional({ nullable: true })
  gender?: string | null;

  @ApiPropertyOptional({ nullable: true, type: Date })
  dateOfBirth?: Date | null;

  @ApiProperty()
  status: string;
}

/**
 * Account Response DTO
 */
export class AccountResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty({ nullable: true })
  name: string | null;

  @ApiProperty()
  accountGroupId: string;

  @ApiProperty()
  status: string;

  @ApiPropertyOptional({ nullable: true })
  bankAccountNumber?: string | null;

  @ApiPropertyOptional({ nullable: true })
  bankName?: string | null;

  @ApiPropertyOptional({ nullable: true })
  bankCode?: string | null;

  @ApiPropertyOptional({ nullable: true })
  beneficiaryName?: string | null;
}
