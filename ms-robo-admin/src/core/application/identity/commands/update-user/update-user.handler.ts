import { Inject, Injectable } from '@nestjs/common';
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { UpdateUserCommand } from './update-user.command';
import { UpdateUserResult } from './update-user.result';
import {
  UserNotFoundError,
  UsernameAlreadyExistsError,
  InvalidRoleError,
} from '@core/domain/identity/errors/identity.errors';
import { UserRepositoryPort } from '../../ports/user-repository.port';
import { PasswordHasherPort } from '../../ports/password-hasher.port';
import {
  USER_REPOSITORY,
  PASSWORD_HASHER,
} from '@shared/constants/injection-tokens';
import { RoleRepository } from '@persistence/repositories';

@Injectable()
@CommandHandler(UpdateUserCommand)
export class UpdateUserHandler
  implements ICommandHandler<UpdateUserCommand, UpdateUserResult>
{
  constructor(
    @Inject(USER_REPOSITORY)
    private readonly userRepository: UserRepositoryPort,
    @Inject(PASSWORD_HASHER)
    private readonly passwordHasher: PasswordHasherPort,
    private readonly roleRepository: RoleRepository,
  ) {}

  async execute(command: UpdateUserCommand): Promise<UpdateUserResult> {
    // Check if user exists
    const existingUser = await this.userRepository.findById(command.id);
    if (!existingUser) {
      throw new UserNotFoundError(command.id);
    }

    // Check username uniqueness if being changed
    if (command.username) {
      const userWithUsername = await this.userRepository.findByUsername(
        command.username,
      );
      if (userWithUsername && userWithUsername.id !== command.id) {
        throw new UsernameAlreadyExistsError(command.username);
      }
    }

    // Hash password if provided and different from current
    let hashedPassword: string | undefined;
    if (command.password && command.password !== existingUser.password) {
      hashedPassword = await this.passwordHasher.hash(command.password);
    }

    // Validate new roleId if provided
    let newRoleId: string | undefined;
    if (command.roleId) {
      const role = await this.roleRepository.findById(command.roleId);
      if (!role) {
        throw new InvalidRoleError(command.roleId);
      }
      newRoleId = role.id;
    }

    // Update user (ONLY USER fields - no role migration or entity creation)
    // Filter out undefined values so PATCH only updates provided fields
    const payload: Record<string, unknown> = {
      username: command.username,
      password: hashedPassword,
      roleId: newRoleId,
      firstName: command.firstName,
      lastName: command.lastName,
    };
    const filteredPayload = Object.fromEntries(
      Object.entries(payload).filter(([, v]) => v !== undefined),
    );

    const updated = await this.userRepository.update(
      command.id,
      filteredPayload,
    );

    if (!updated) {
      throw new UserNotFoundError(command.id);
    }

    return { user: updated };
  }
}
