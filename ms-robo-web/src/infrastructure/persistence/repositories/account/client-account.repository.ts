import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ClientAccountEntity } from '@persistence/entities';
import { ClientAccountRepository } from '../abstracts/account.repository';
import {
  createEntity,
  updateAndReloadEntity,
} from '../shared/base-repository.utils';

@Injectable()
export class ClientAccountRelationalRepository
  implements ClientAccountRepository
{
  constructor(
    @InjectRepository(ClientAccountEntity)
    private readonly repository: Repository<ClientAccountEntity>,
  ) {}

  async findByClientAndAccount(
    clientId: string,
    accountId: string,
  ): Promise<ClientAccountEntity | null> {
    return this.repository.findOne({
      where: { clientId, accountId },
    });
  }

  async findByClient(clientId: string): Promise<ClientAccountEntity[]> {
    return this.repository.find({
      where: { clientId },
      relations: ['account'],
      order: { priority: 'ASC' },
    });
  }

  async findByAccount(accountId: string): Promise<ClientAccountEntity[]> {
    return this.repository.find({
      where: { accountId },
      relations: ['client'],
      order: { priority: 'ASC' },
    });
  }

  async create(
    data: Partial<ClientAccountEntity>,
  ): Promise<ClientAccountEntity> {
    return createEntity(this.repository, data);
  }

  async update(
    id: string,
    data: Partial<ClientAccountEntity>,
  ): Promise<ClientAccountEntity> {
    return updateAndReloadEntity(
      this.repository,
      id,
      data,
      (id) => this.repository.findOne({ where: { id } }),
      'ClientAccount',
    );
  }

  async delete(id: string): Promise<void> {
    await this.repository.delete(id);
  }
}
