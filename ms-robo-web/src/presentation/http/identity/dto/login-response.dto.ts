import { ApiProperty } from '@nestjs/swagger';
import { Exclude, Expose, Type } from 'class-transformer';
import {
  AgentResponseDto,
  ClientResponseDto,
  AccountResponseDto,
} from './user-related.dto';

@Exclude()
export class UserResponseDto {
  @Expose()
  @ApiProperty()
  id: string;

  @Expose()
  @ApiProperty()
  username: string;

  @Expose()
  @ApiProperty()
  roleId: string;

  @Expose()
  @ApiProperty({ nullable: true })
  role?: string | null;

  @Expose()
  @ApiProperty({ nullable: true })
  firstName?: string | null;

  @Expose()
  @ApiProperty({ nullable: true })
  lastName?: string | null;

  @Expose()
  @ApiProperty()
  companyId: string;

  @Expose()
  @ApiProperty({ nullable: true })
  contactId?: string | null;

  @Expose()
  @ApiProperty()
  createdAt: Date;

  @Expose()
  @ApiProperty()
  updatedAt: Date;

  // Related entities (optional - loaded via findByIdWithRelations)
  @Expose()
  @ApiProperty({
    type: () => AgentResponseDto,
    nullable: true,
    required: false,
  })
  @Type(() => AgentResponseDto)
  agent?: AgentResponseDto | null;

  @Expose()
  @ApiProperty({
    type: () => ClientResponseDto,
    nullable: true,
    required: false,
  })
  @Type(() => ClientResponseDto)
  client?: ClientResponseDto | null;

  @Expose()
  @ApiProperty({
    type: () => AccountResponseDto,
    nullable: true,
    required: false,
  })
  @Type(() => AccountResponseDto)
  account?: AccountResponseDto | null;
}

export class LoginResponseDto {
  @ApiProperty()
  token: string;

  @ApiProperty()
  refreshToken: string;

  @ApiProperty()
  tokenExpires: number;

  @ApiProperty({ type: () => UserResponseDto })
  user: UserResponseDto;
}
