import { ApiProperty } from '@nestjs/swagger';
import type { AccountGroupEntity } from '@persistence/entities';

export class AccountGroupResponseDto {
  @ApiProperty({ example: 'AGR-00000001' })
  id: string;

  @ApiProperty({ example: 'Premium Cash Account' })
  name: string;

  @ApiProperty({ example: 'Cash' })
  category: string;

  @ApiProperty({ example: 'UTrade' })
  tradeSource: string;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty({ nullable: true })
  updatedAt: Date | null;

  static fromEntity(entity: AccountGroupEntity): AccountGroupResponseDto {
    return {
      id: entity.id,
      name: entity.name ?? '',
      category: entity.category ?? '',
      tradeSource: entity.tradeSource ?? '',
      createdAt: entity.createdAt,
      updatedAt: entity.updatedAt,
    };
  }
}
