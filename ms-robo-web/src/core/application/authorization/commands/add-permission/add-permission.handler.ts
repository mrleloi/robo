import { Inject, Injectable } from '@nestjs/common';
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { AddPermissionCommand } from './add-permission.command';
import { RolePermissionResult } from '../../queries/get-roles/get-roles.result';
import {
  ROLE_REPOSITORY,
  ID_GENERATOR,
} from '@shared/constants/injection-tokens';
import { RoleRepository } from '@persistence/repositories/abstracts';
import { IdGeneratorPort } from '@core/application/shared/ports/id-generator.port';
import {
  RoleNotFoundError,
  InvalidPermissionCodeError,
} from '@core/domain/authorization/errors';

@Injectable()
@CommandHandler(AddPermissionCommand)
export class AddPermissionHandler
  implements ICommandHandler<AddPermissionCommand, RolePermissionResult>
{
  constructor(
    @Inject(ROLE_REPOSITORY)
    private readonly roleRepository: RoleRepository,
    @Inject(ID_GENERATOR)
    private readonly idGenerator: IdGeneratorPort,
  ) {}

  async execute(command: AddPermissionCommand): Promise<RolePermissionResult> {
    // Verify role exists
    const role = await this.roleRepository.findById(command.roleId);
    if (!role) {
      throw new RoleNotFoundError(command.roleId);
    }

    // Parse permission code
    const [resource, action] = command.permissionCode.split(':');
    if (!resource || !action) {
      throw new InvalidPermissionCodeError(command.permissionCode);
    }

    // Generate ID for the permission
    const permissionId = await this.idGenerator.generate('RPERM');

    // Add permission to role
    const permission = await this.roleRepository.addPermissionToRole(
      command.roleId,
      {
        id: permissionId,
        permissionCode: command.permissionCode,
        resource,
        action,
        scope: command.scope,
      },
    );

    return {
      code: permission.permissionCode,
      resource: permission.resource,
      action: permission.action,
      scope: permission.scope,
    };
  }
}
