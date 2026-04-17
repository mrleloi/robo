import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import type { ClientEntity } from '@persistence/entities';
import type { PaginatedResult } from '@shared/types/pagination.type';

export class ClientResponseDto {
  @ApiProperty({ example: 'CLT-00000001' })
  id: string;

  @ApiPropertyOptional({ example: 'John Doe' })
  name: string | null;

  @ApiPropertyOptional({ example: 'JD' })
  shortName: string | null;

  @ApiPropertyOptional({ example: 'S1234567A' })
  nric: string | null;

  @ApiPropertyOptional({ example: 'Male' })
  gender: string | null;

  @ApiPropertyOptional({ example: '1990-01-01' })
  dateOfBirth: string | null;

  @ApiProperty({ example: 'active' })
  status: string;

  @ApiPropertyOptional({ example: 'USR-00000001' })
  userId: string | null;

  @ApiProperty()
  createdAt: Date;

  @ApiPropertyOptional()
  updatedAt: Date | null;

  static fromEntity(entity: ClientEntity): ClientResponseDto {
    const dto = new ClientResponseDto();
    dto.id = entity.id;
    dto.name = entity.name;
    dto.shortName = entity.shortName;
    dto.nric = entity.nric;
    dto.gender = entity.gender;
    dto.dateOfBirth = entity.dateOfBirth
      ? entity.dateOfBirth.toISOString().split('T')[0]
      : null;
    dto.status = entity.status;
    dto.userId = entity.userId;
    dto.createdAt = entity.createdAt;
    dto.updatedAt = entity.updatedAt;
    return dto;
  }
}

export class PaginatedClientResponseDto {
  @ApiProperty({ type: [ClientResponseDto] })
  data: ClientResponseDto[];

  @ApiProperty({ example: 100 })
  total: number;

  @ApiProperty({ example: 1 })
  page: number;

  @ApiProperty({ example: 20 })
  limit: number;

  @ApiProperty({ example: 5 })
  totalPages: number;

  static fromResult(
    result: PaginatedResult<ClientEntity>,
  ): PaginatedClientResponseDto {
    const dto = new PaginatedClientResponseDto();
    dto.data = result.data.map(ClientResponseDto.fromEntity);
    dto.total = result.total;
    dto.page = result.page;
    dto.limit = result.limit;
    dto.totalPages = result.totalPages;
    return dto;
  }
}
