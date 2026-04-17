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
      createdAt: entity.createdAt,
      updatedAt: entity.updatedAt,
    };
  }
}
