import { Inject, Injectable } from '@nestjs/common';
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { CreateUserCommand } from './create-user.command';
import { CreateUserResult } from './create-user.result';
import {
  UsernameAlreadyExistsError,
  InvalidRoleError,
  CompanyNotFoundError,
} from '@core/domain/identity/errors/identity.errors';
import { UserRepositoryPort } from '../../ports/user-repository.port';
import { PasswordHasherPort } from '../../ports/password-hasher.port';
import {
  USER_REPOSITORY,
  PASSWORD_HASHER,
} from '@shared/constants/injection-tokens';
import { CompanyRepository, RoleRepository } from '@persistence/repositories';

@Injectable()
@CommandHandler(CreateUserCommand)
export class CreateUserHandler
  implements ICommandHandler<CreateUserCommand, CreateUserResult>
{
  constructor(
    @Inject(USER_REPOSITORY)
    private readonly userRepository: UserRepositoryPort,
    @Inject(PASSWORD_HASHER)
    private readonly passwordHasher: PasswordHasherPort,
    private readonly companyRepository: CompanyRepository,
    private readonly roleRepository: RoleRepository,
  ) {}

  async execute(command: CreateUserCommand): Promise<CreateUserResult> {
    // Validate company exists
    if (command.companyId) {
      const company = await this.companyRepository.findById(command.companyId);
      if (!company) {
        throw new CompanyNotFoundError(command.companyId);
      }
    }

    // Check if username already exists
    if (command.username) {
      const existingUser = await this.userRepository.findByUsername(
        command.username,
      );
      if (existingUser) {
        throw new UsernameAlreadyExistsError(command.username);
      }
    }

    // Hash password if provided
    let hashedPassword: string | undefined;
    if (command.password) {
      hashedPassword = await this.passwordHasher.hash(command.password);
    }

    // Validate roleId and get role
    if (!command.roleId) {
      throw new InvalidRoleError('Role is required');
    }

    const role = await this.roleRepository.findById(command.roleId);
    if (!role) {
      throw new InvalidRoleError(command.roleId);
    }

    // Create user (ONLY USER - no Agent/Client/Account)
    const user = await this.userRepository.create({
      username: command.username,
      password: hashedPassword,
      roleId: role.id,
      firstName: command.firstName ?? null,
      lastName: command.lastName ?? null,
      companyId: command.companyId!,
      contactId: command.contactId ?? null,
    });

    return { user };
  }
}
