import { Inject, Injectable } from '@nestjs/common';
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { DeleteRoleCommand } from './delete-role.command';
import { ROLE_REPOSITORY } from '@shared/constants/injection-tokens';
import {
  RoleRepository,
  UserRepository,
} from '@persistence/repositories/abstracts';
import {
  RoleNotFoundError,
  CannotDeleteSystemRoleError,
  RoleInUseError,
} from '@core/domain/authorization/errors';

@Injectable()
@CommandHandler(DeleteRoleCommand)
export class DeleteRoleHandler
  implements ICommandHandler<DeleteRoleCommand, void>
{
  constructor(
    @Inject(ROLE_REPOSITORY)
    private readonly roleRepository: RoleRepository,
    private readonly userRepository: UserRepository,
  ) {}

  async execute(command: DeleteRoleCommand): Promise<void> {
    const role = await this.roleRepository.findById(command.roleId);
    if (!role) {
      throw new RoleNotFoundError(command.roleId);
    }

    // Prevent deletion of system roles
    if (role.isSystem) {
      throw new CannotDeleteSystemRoleError(role.name);
    }

    // Check if any users are assigned to this role
    const userCount = await this.userRepository.countByRoleId(command.roleId);
    if (userCount > 0) {
      throw new RoleInUseError(command.roleId, userCount);
    }

    // Soft delete the role
    await this.roleRepository.softDelete(command.roleId);
  }
}
