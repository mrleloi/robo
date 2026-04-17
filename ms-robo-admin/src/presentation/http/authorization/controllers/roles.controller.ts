import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiQuery,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { PermissionGuard } from '@presentation/http/shared/guards/permission.guard';
import { RequirePermission } from '@presentation/http/shared/decorators/require-permission.decorator';

// Commands
import { CreateRoleCommand } from '@core/application/authorization/commands/create-role/create-role.command';
import { UpdateRoleCommand } from '@core/application/authorization/commands/update-role/update-role.command';
import { DeleteRoleCommand } from '@core/application/authorization/commands/delete-role/delete-role.command';
import { AddPermissionCommand } from '@core/application/authorization/commands/add-permission/add-permission.command';
import { RemovePermissionCommand } from '@core/application/authorization/commands/remove-permission/remove-permission.command';

// Queries
import { GetRolesQuery } from '@core/application/authorization/queries/get-roles/get-roles.query';
import { GetRoleByIdQuery } from '@core/application/authorization/queries/get-role-by-id/get-role-by-id.query';

// DTOs
import {
  CreateRoleDto,
  UpdateRoleDto,
  AddPermissionDto,
  RoleResponseDto,
  PermissionResponseDto,
} from '../dto';

// Result types
import type { RoleResult } from '@core/application/authorization/queries/get-roles/get-roles.result';

@ApiTags('Roles')
@ApiBearerAuth()
@ApiUnauthorizedResponse({
  description: 'Unauthorized - Invalid or missing token',
})
@ApiForbiddenResponse({ description: 'Forbidden - Insufficient permissions' })
@UseGuards(PermissionGuard)
@RequirePermission('roles:manage')
@Controller({
  path: 'roles',
  version: '1',
})
export class RolesController {
  constructor(
    private readonly commandBus: CommandBus,
    private readonly queryBus: QueryBus,
  ) {}

  @ApiOperation({
    summary: 'Create a new role',
    description:
      'Create a new role with optional initial permissions. ' +
      'Role names must be unique.',
  })
  @ApiCreatedResponse({
    type: RoleResponseDto,
    description: 'The created role',
  })
  @Post()
  @HttpCode(HttpStatus.CREATED)
  async create(@Body() dto: CreateRoleDto): Promise<RoleResponseDto> {
    const result: RoleResult = await this.commandBus.execute(
      new CreateRoleCommand(
        dto.name,
        dto.displayName,
        dto.description ?? null,
        dto.permissions?.map((p) => ({
          code: p.code,
          scope: p.scope,
        })) ?? [],
      ),
    );

    return this.toRoleResponse(result);
  }

  @ApiOperation({
    summary: 'Get all roles',
    description: 'Retrieve all roles, optionally with their permissions.',
  })
  @ApiQuery({
    name: 'includePermissions',
    required: false,
    type: Boolean,
    description: 'Include permissions in the response',
  })
  @ApiOkResponse({
    type: [RoleResponseDto],
    description: 'List of roles',
  })
  @Get()
  @HttpCode(HttpStatus.OK)
  async findAll(
    @Query('includePermissions') includePermissions?: string,
  ): Promise<RoleResponseDto[]> {
    const includePerms = includePermissions === 'true';
    const results: RoleResult[] = await this.queryBus.execute(
      new GetRolesQuery(includePerms),
    );

    return results.map((r) => this.toRoleResponse(r));
  }

  @ApiOperation({
    summary: 'Get role by ID',
    description: 'Retrieve a specific role by its ID with permissions.',
  })
  @ApiOkResponse({
    type: RoleResponseDto,
    description: 'The role with permissions',
  })
  @Get(':id')
  @HttpCode(HttpStatus.OK)
  async findOne(@Param('id') id: string): Promise<RoleResponseDto> {
    const result: RoleResult = await this.queryBus.execute(
      new GetRoleByIdQuery(id, true),
    );
    return this.toRoleResponse(result);
  }

  @ApiOperation({
    summary: 'Update role',
    description:
      'Update role name, display name, or description. ' +
      'System roles cannot have their name changed.',
  })
  @ApiOkResponse({
    type: RoleResponseDto,
    description: 'The updated role',
  })
  @Patch(':id')
  @HttpCode(HttpStatus.OK)
  async update(
    @Param('id') id: string,
    @Body() dto: UpdateRoleDto,
  ): Promise<RoleResponseDto> {
    const result: RoleResult = await this.commandBus.execute(
      new UpdateRoleCommand(id, dto.name, dto.displayName, dto.description),
    );

    return this.toRoleResponse(result);
  }

  @ApiOperation({
    summary: 'Delete role',
    description:
      'Soft delete a role. System roles cannot be deleted. ' +
      'Roles with assigned users cannot be deleted.',
  })
  @ApiNoContentResponse({ description: 'Role deleted successfully' })
  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  async remove(@Param('id') id: string): Promise<void> {
    await this.commandBus.execute(new DeleteRoleCommand(id));
  }

  // =========================================================================
  // Permission Management
  // =========================================================================

  @ApiOperation({
    summary: 'Add permission to role',
    description: 'Add a new permission to an existing role.',
  })
  @ApiCreatedResponse({
    type: PermissionResponseDto,
    description: 'The added permission',
  })
  @Post(':id/permissions')
  @HttpCode(HttpStatus.CREATED)
  async addPermission(
    @Param('id') roleId: string,
    @Body() dto: AddPermissionDto,
  ): Promise<PermissionResponseDto> {
    const result = await this.commandBus.execute(
      new AddPermissionCommand(roleId, dto.permissionCode, dto.scope),
    );

    return {
      code: result.code,
      resource: result.resource,
      action: result.action,
      scope: result.scope,
    };
  }

  @ApiOperation({
    summary: 'Remove permission from role',
    description: 'Remove a permission from an existing role.',
  })
  @ApiNoContentResponse({ description: 'Permission removed successfully' })
  @Delete(':id/permissions/:permissionCode')
  @HttpCode(HttpStatus.NO_CONTENT)
  async removePermission(
    @Param('id') roleId: string,
    @Param('permissionCode') permissionCode: string,
  ): Promise<void> {
    await this.commandBus.execute(
      new RemovePermissionCommand(roleId, permissionCode),
    );
  }

  // =========================================================================
  // Response Mapping
  // =========================================================================

  private toRoleResponse(result: RoleResult): RoleResponseDto {
    return {
      id: result.id,
      name: result.name,
      displayName: result.displayName,
      description: result.description,
      isSystem: result.isSystem,
      permissions: result.permissions?.map((p) => ({
        code: p.code,
        resource: p.resource,
        action: p.action,
        scope: p.scope,
      })),
      createdAt: result.createdAt,
      updatedAt: result.updatedAt,
    };
  }
}
