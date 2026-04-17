import { Inject, Injectable } from '@nestjs/common';
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { DeleteUserCommand } from './delete-user.command';
import { UserRepositoryPort } from '../../ports/user-repository.port';
import {
  UserNotFoundError,
  InvalidRoleError,
} from '@core/domain/identity/errors/identity.errors';
import { UserRegistrationService } from '@core/domain/identity/services/user-registration.service';
import { USER_REPOSITORY } from '@shared/constants/injection-tokens';
import {
  AgentRepository,
  AccountRepository,
  ClientRepository,
  ClientAccountRepository,
  RoleRepository,
} from '@persistence/repositories';

@Injectable()
@CommandHandler(DeleteUserCommand)
export class DeleteUserHandler
  implements ICommandHandler<DeleteUserCommand, void>
{
  constructor(
    @Inject(USER_REPOSITORY)
    private readonly userRepository: UserRepositoryPort,
    private readonly agentRepository: AgentRepository,
    private readonly clientRepository: ClientRepository,
    private readonly accountRepository: AccountRepository,
    private readonly clientAccountRepository: ClientAccountRepository,
    private readonly roleRepository: RoleRepository,
  ) {}

  async execute(command: DeleteUserCommand): Promise<void> {
    // Check if user exists
    const user = await this.userRepository.findById(command.id);
    if (!user) {
      throw new UserNotFoundError(command.id);
    }

    // Get the user's role to determine userType
    const role = await this.roleRepository.findById(user.roleId);
    if (!role) {
      throw new InvalidRoleError(user.roleId);
    }

    // Cascade soft-delete related entities based on userType
    if (UserRegistrationService.isAgentUserType(role.userType)) {
      await this.softDeleteAgentEntities(command.id);
    } else if (UserRegistrationService.isClientUserType(role.userType)) {
      await this.softDeleteClientEntities(command.id);
    }

    // Soft-delete user
    await this.userRepository.remove(command.id);
  }

  private async softDeleteAgentEntities(userId: string): Promise<void> {
    const agent = await this.agentRepository.findByUser(userId);
    if (agent) {
      // Soft-delete accounts owned by this agent
      const accounts = await this.accountRepository.findByAgent(agent.id);
      for (const account of accounts) {
        await this.accountRepository.softDelete(account.id);
      }
      // Soft-delete agent
      await this.agentRepository.softDelete(agent.id);
    }
  }

  private async softDeleteClientEntities(userId: string): Promise<void> {
    const client = await this.clientRepository.findByUser(userId);
    if (client) {
      // Get and soft-delete client accounts
      const clientAccounts = await this.clientAccountRepository.findByClient(
        client.id,
      );
      for (const ca of clientAccounts) {
        await this.accountRepository.softDelete(ca.accountId);
        await this.clientAccountRepository.delete(ca.id);
      }
      // Soft-delete client
      await this.clientRepository.softDelete(client.id);
    }
  }
}
