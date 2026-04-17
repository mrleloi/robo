import { Inject, Injectable } from '@nestjs/common';
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { UpdateRoleCommand } from './update-role.command';
import { RoleResult } from '../../queries/get-roles/get-roles.result';
import { ROLE_REPOSITORY } from '@shared/constants/injection-tokens';
import { RoleRepository } from '@persistence/repositories/abstracts';
import {
  RoleNotFoundError,
  RoleNameAlreadyExistsError,
  CannotModifySystemRoleError,
} from '@core/domain/authorization/errors';

@Injectable()
@CommandHandler(UpdateRoleCommand)
export class UpdateRoleHandler
  implements ICommandHandler<UpdateRoleCommand, RoleResult>
{
  constructor(
    @Inject(ROLE_REPOSITORY)
    private readonly roleRepository: RoleRepository,
  ) {}

  async execute(command: UpdateRoleCommand): Promise<RoleResult> {
    const existingRole = await this.roleRepository.findByIdWithPermissions(
      command.roleId,
    );
    if (!existingRole) {
      throw new RoleNotFoundError(command.roleId);
    }

    // Check if trying to modify system role name
    if (command.name && existingRole.isSystem) {
      throw new CannotModifySystemRoleError('rename');
    }

    // Check if new name already exists (if changing name)
    if (command.name && command.name !== existingRole.name) {
      const roleWithName = await this.roleRepository.findByName(command.name);
      if (roleWithName) {
        throw new RoleNameAlreadyExistsError(command.name);
      }
    }

    // Build update payload
    const updateData: Partial<{
      name: string;
      displayName: string;
      description: string | null;
    }> = {};

    if (command.name !== undefined) {
      updateData.name = command.name;
    }
    if (command.displayName !== undefined) {
      updateData.displayName = command.displayName;
    }
    if (command.description !== undefined) {
      updateData.description = command.description;
    }

    // Update the role
    const updatedRole = await this.roleRepository.update(
      command.roleId,
      updateData,
    );

    return {
      id: updatedRole.id,
      name: updatedRole.name,
      displayName: updatedRole.displayName,
      description: updatedRole.description,
      isSystem: updatedRole.isSystem,
      permissions: existingRole.permissions?.map((p) => ({
        code: p.permissionCode,
        resource: p.resource,
        action: p.action,
        scope: p.scope,
      })),
      createdAt: updatedRole.createdAt,
      updatedAt: updatedRole.updatedAt,
    };
  }
}
