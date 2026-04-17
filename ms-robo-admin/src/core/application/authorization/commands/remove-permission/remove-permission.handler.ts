import { Inject, Injectable } from '@nestjs/common';
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { RemovePermissionCommand } from './remove-permission.command';
import { ROLE_REPOSITORY } from '@shared/constants/injection-tokens';
import { RoleRepository } from '@persistence/repositories/abstracts';
import {
  RoleNotFoundError,
  PermissionNotFoundError,
} from '@core/domain/authorization/errors';

@Injectable()
@CommandHandler(RemovePermissionCommand)
export class RemovePermissionHandler
  implements ICommandHandler<RemovePermissionCommand, void>
{
  constructor(
    @Inject(ROLE_REPOSITORY)
    private readonly roleRepository: RoleRepository,
  ) {}

  async execute(command: RemovePermissionCommand): Promise<void> {
    // Verify role exists
    const role = await this.roleRepository.findById(command.roleId);
    if (!role) {
      throw new RoleNotFoundError(command.roleId);
    }

    // Verify permission exists on the role
    const hasPermission = await this.roleRepository.hasPermission(
      command.roleId,
      command.permissionCode,
    );
    if (!hasPermission) {
      throw new PermissionNotFoundError(command.permissionCode);
    }

    // Remove permission from role
    await this.roleRepository.removePermissionFromRole(
      command.roleId,
      command.permissionCode,
    );
  }
}
