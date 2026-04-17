import { Injectable, NotFoundException } from '@nestjs/common';
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { DeleteAccountGroupCommand } from './delete-account-group.command';
import { AccountGroupRepository } from '@persistence/repositories/abstracts';

@Injectable()
@CommandHandler(DeleteAccountGroupCommand)
export class DeleteAccountGroupHandler
  implements ICommandHandler<DeleteAccountGroupCommand, void>
{
  constructor(
    private readonly accountGroupRepository: AccountGroupRepository,
  ) {}

  async execute(command: DeleteAccountGroupCommand): Promise<void> {
    const existing = await this.accountGroupRepository.findById(command.id);

    if (!existing) {
      throw new NotFoundException(
        `Account group with ID ${command.id} not found`,
      );
    }

    await this.accountGroupRepository.softDelete(command.id);
  }
}
