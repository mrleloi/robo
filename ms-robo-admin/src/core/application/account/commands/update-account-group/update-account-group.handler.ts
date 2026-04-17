import { Injectable, NotFoundException } from '@nestjs/common';
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { UpdateAccountGroupCommand } from './update-account-group.command';
import { AccountGroupRepository } from '@persistence/repositories/abstracts';
import type { AccountGroupEntity } from '@persistence/entities';

@Injectable()
@CommandHandler(UpdateAccountGroupCommand)
export class UpdateAccountGroupHandler
  implements ICommandHandler<UpdateAccountGroupCommand, AccountGroupEntity>
{
  constructor(
    private readonly accountGroupRepository: AccountGroupRepository,
  ) {}

  async execute(
    command: UpdateAccountGroupCommand,
  ): Promise<AccountGroupEntity> {
    const existing = await this.accountGroupRepository.findById(command.id);

    if (!existing) {
      throw new NotFoundException(
        `Account group with ID ${command.id} not found`,
      );
    }

    const updateData: Partial<AccountGroupEntity> = {};

    if (command.name !== undefined) {
      updateData.name = command.name;
    }
    if (command.category !== undefined) {
      updateData.category = command.category;
    }
    if (command.tradeSource !== undefined) {
      updateData.tradeSource = command.tradeSource;
    }

    return this.accountGroupRepository.update(command.id, updateData);
  }
}
