import { Inject, Injectable } from '@nestjs/common';
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { CreateAccountGroupCommand } from './create-account-group.command';
import { ID_GENERATOR } from '@shared/constants/injection-tokens';
import { AccountGroupRepository } from '@persistence/repositories/abstracts';
import { IdGeneratorPort } from '@core/application/shared/ports/id-generator.port';
import { EntityTypes } from '@core/domain/shared/entity-types';
import type { AccountGroupEntity } from '@persistence/entities';

@Injectable()
@CommandHandler(CreateAccountGroupCommand)
export class CreateAccountGroupHandler
  implements ICommandHandler<CreateAccountGroupCommand, AccountGroupEntity>
{
  constructor(
    private readonly accountGroupRepository: AccountGroupRepository,
    @Inject(ID_GENERATOR)
    private readonly idGenerator: IdGeneratorPort,
  ) {}

  async execute(
    command: CreateAccountGroupCommand,
  ): Promise<AccountGroupEntity> {
    const id = await this.idGenerator.generate(EntityTypes.ACCOUNT_GROUP);

    return this.accountGroupRepository.create({
      id,
      name: command.name,
      category: command.category,
      tradeSource: command.tradeSource,
    });
  }
}
