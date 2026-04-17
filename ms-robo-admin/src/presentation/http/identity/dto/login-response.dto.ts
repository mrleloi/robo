import { ApiProperty } from '@nestjs/swagger';
import { Exclude, Expose, Type } from 'class-transformer';
import {
  AgentResponseDto,
  ClientResponseDto,
  AccountResponseDto,
} from './user-related.dto';
import type { User } from '@core/domain/identity/entities/user.entity';
import type { UserWithRelations } from '@core/application/identity/ports/user-repository.port';
import type { GetUserResult } from '@core/application/identity/queries/get-user/get-user.result';

@Exclude()
export class RoleResponseDto {
  @Expose()
  @ApiProperty()
  id: string;

  @Expose()
  @ApiProperty()
  name: string;

  @Expose()
  @ApiProperty()
  displayName: string;
}

@Exclude()
export class PermissionResponseDto {
  @Expose()
  @ApiProperty()
  code: string;

  @Expose()
  @ApiProperty()
  scope: string;
}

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

  @Expose()
  @ApiProperty({
    type: () => RoleResponseDto,
    nullable: true,
    required: false,
  })
  @Type(() => RoleResponseDto)
  role?: RoleResponseDto | null;

  @Expose()
  @ApiProperty({
    type: () => [PermissionResponseDto],
    required: false,
  })
  @Type(() => PermissionResponseDto)
  permissions?: PermissionResponseDto[];

  static fromUser(user: User): UserResponseDto {
    const dto = new UserResponseDto();
    dto.id = user.id;
    dto.username = user.username;
    dto.roleId = user.roleId;
    dto.firstName = user.firstName;
    dto.lastName = user.lastName;
    dto.companyId = user.companyId;
    dto.contactId = user.contactId;
    dto.createdAt = user.createdAt;
    dto.updatedAt = user.updatedAt;
    return dto;
  }

  static fromUserWithRelations(
    result: UserWithRelations | GetUserResult,
  ): UserResponseDto {
    const dto = UserResponseDto.fromUser(result.user);
    dto.agent = result.agent ?? undefined;
    dto.client = result.client ?? undefined;
    dto.account = result.account ?? undefined;

    if ('role' in result && result.role) {
      dto.role = result.role;
    }
    if ('permissions' in result && result.permissions) {
      dto.permissions = result.permissions;
    }

    return dto;
  }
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
