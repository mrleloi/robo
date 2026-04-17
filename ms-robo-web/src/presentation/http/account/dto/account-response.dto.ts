import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import type { AccountEntity, EntityStatus } from '@persistence/entities';

export class AccountResponseDto {
  @ApiProperty({ example: 'ACC-00000001' })
  id: string;

  @ApiPropertyOptional({ example: 'My Investment Account', nullable: true })
  name: string | null;

  @ApiPropertyOptional({ example: 'Investment', nullable: true })
  shortName: string | null;

  @ApiProperty({ example: 'active' })
  status: EntityStatus;

  @ApiPropertyOptional({ example: '1234567890', nullable: true })
  bankAccountNumber: string | null;

  @ApiPropertyOptional({ example: 'United Overseas Bank', nullable: true })
  bankName: string | null;

  @ApiPropertyOptional({ example: 'UOVBSGSG', nullable: true })
  bankCode: string | null;

  @ApiPropertyOptional({ example: 'John Doe', nullable: true })
  beneficiaryName: string | null;

  @ApiProperty()
  createdAt: Date;

  @ApiPropertyOptional({ nullable: true })
  updatedAt: Date | null;

  static fromEntity(entity: AccountEntity): AccountResponseDto {
    return {
      id: entity.id,
      name: entity.name,
      shortName: entity.shortName,
      status: entity.status,
      bankAccountNumber: entity.bankAccountNumber,
      bankName: entity.bankName,
      bankCode: entity.bankCode,
      beneficiaryName: entity.beneficiaryName,
      createdAt: entity.createdAt,
      updatedAt: entity.updatedAt,
    };
  }
}
