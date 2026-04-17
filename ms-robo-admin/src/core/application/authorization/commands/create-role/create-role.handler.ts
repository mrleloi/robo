import { Inject, Injectable } from '@nestjs/common';
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { CreateRoleCommand } from './create-role.command';
import {
  RoleResult,
  RolePermissionResult,
} from '../../queries/get-roles/get-roles.result';
import {
  ROLE_REPOSITORY,
  ID_GENERATOR,
} from '@shared/constants/injection-tokens';
import { RoleRepository } from '@persistence/repositories/abstracts';
import { IdGeneratorPort } from '@core/application/shared/ports/id-generator.port';
import { RoleNameAlreadyExistsError } from '@core/domain/authorization/errors';
import { EntityTypes } from '@core/domain/shared/entity-types';

@Injectable()
@CommandHandler(CreateRoleCommand)
export class CreateRoleHandler
  implements ICommandHandler<CreateRoleCommand, RoleResult>
{
  constructor(
    @Inject(ROLE_REPOSITORY)
    private readonly roleRepository: RoleRepository,
    @Inject(ID_GENERATOR)
    private readonly idGenerator: IdGeneratorPort,
  ) {}

  async execute(command: CreateRoleCommand): Promise<RoleResult> {
    // Check if role name already exists
    const existingRole = await this.roleRepository.findByName(command.name);
    if (existingRole) {
      throw new RoleNameAlreadyExistsError(command.name);
    }

    // Generate ID for the role
    const roleId = await this.idGenerator.generate(EntityTypes.ROLE);

    // Create the role
    const role = await this.roleRepository.create({
      id: roleId,
      name: command.name,
      displayName: command.displayName,
      description: command.description,
      isSystem: false,
    });

    // Add permissions if provided
    const permissions: RolePermissionResult[] = [];
    for (const perm of command.permissions) {
      const [resource, action] = perm.code.split(':');
      const permissionId = await this.idGenerator.generate(
        EntityTypes.ROLE_PERMISSION,
      );
      const permission = await this.roleRepository.addPermissionToRole(roleId, {
        id: permissionId,
        permissionCode: perm.code,
        resource: resource || '',
        action: action || '',
        scope: perm.scope ?? 'global',
      });
      permissions.push({
        code: permission.permissionCode,
        resource: permission.resource,
        action: permission.action,
        scope: permission.scope,
      });
    }

    return {
      id: role.id,
      name: role.name,
      displayName: role.displayName,
      description: role.description,
      isSystem: role.isSystem,
      permissions,
      createdAt: role.createdAt,
      updatedAt: role.updatedAt,
    };
  }
}
