import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsArray,
  ValidateNested,
  IsEnum,
} from 'class-validator';
import { Type } from 'class-transformer';
import { PermissionScope } from '@core/domain/authorization/value-objects/permission.vo';

// ============================================================================
// Permission DTOs
// ============================================================================

export class PermissionDto {
  @ApiProperty({
    example: 'users:read',
    description: 'Permission code in format resource:action',
  })
  @IsString()
  @IsNotEmpty()
  code: string;

  @ApiPropertyOptional({
    enum: ['global', 'company', 'branch', 'own'],
    default: 'global',
    description: 'Permission scope',
  })
  @IsOptional()
  @IsEnum(['global', 'company', 'branch', 'own'])
  scope?: PermissionScope;
}

export class PermissionResponseDto {
  @ApiProperty({ example: 'users:read' })
  code: string;

  @ApiProperty({ example: 'users' })
  resource: string;

  @ApiProperty({ example: 'read' })
  action: string;

  @ApiProperty({ enum: ['global', 'company', 'branch', 'own'] })
  scope: PermissionScope;
}

// ============================================================================
// Create Role DTOs
// ============================================================================

export class CreateRoleDto {
  @ApiProperty({
    example: 'compliance-officer',
    description: 'Unique role name (slug format)',
  })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty({
    example: 'Compliance Officer',
    description: 'Display name for the role',
  })
  @IsString()
  @IsNotEmpty()
  displayName: string;

  @ApiPropertyOptional({
    example: 'Handles compliance and regulatory requirements',
    description: 'Role description',
  })
  @IsOptional()
  @IsString()
  description?: string | null;

  @ApiPropertyOptional({
    type: [PermissionDto],
    description: 'Initial permissions for the role',
  })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => PermissionDto)
  permissions?: PermissionDto[];
}

// ============================================================================
// Update Role DTOs
// ============================================================================

export class UpdateRoleDto {
  @ApiPropertyOptional({
    example: 'compliance-manager',
    description: 'New role name',
  })
  @IsOptional()
  @IsString()
  name?: string;

  @ApiPropertyOptional({
    example: 'Compliance Manager',
    description: 'New display name',
  })
  @IsOptional()
  @IsString()
  displayName?: string;

  @ApiPropertyOptional({
    example: 'Manages compliance team',
    description: 'New description',
  })
  @IsOptional()
  @IsString()
  description?: string | null;
}

// ============================================================================
// Add Permission DTOs
// ============================================================================

export class AddPermissionDto {
  @ApiProperty({
    example: 'accounts:read',
    description: 'Permission code to add',
  })
  @IsString()
  @IsNotEmpty()
  permissionCode: string;

  @ApiPropertyOptional({
    enum: ['global', 'company', 'branch', 'own'],
    default: 'global',
    description: 'Permission scope',
  })
  @IsOptional()
  @IsEnum(['global', 'company', 'branch', 'own'])
  scope?: PermissionScope;
}

// ============================================================================
// Response DTOs
// ============================================================================

export class RoleResponseDto {
  @ApiProperty({ example: 'ROLE-00001' })
  id: string;

  @ApiProperty({ example: 'compliance-officer' })
  name: string;

  @ApiProperty({ example: 'Compliance Officer' })
  displayName: string;

  @ApiPropertyOptional({ example: 'Handles compliance requirements' })
  description: string | null;

  @ApiProperty({ example: false })
  isSystem: boolean;

  @ApiPropertyOptional({ type: [PermissionResponseDto] })
  permissions?: PermissionResponseDto[];

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date | null;
}

export class RoleListResponseDto {
  @ApiProperty({ type: [RoleResponseDto] })
  roles: RoleResponseDto[];
}
