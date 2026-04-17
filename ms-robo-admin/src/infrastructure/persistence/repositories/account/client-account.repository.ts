import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ClientAccountEntity } from '@persistence/entities';
import { ClientAccountRepository } from '../abstracts/account.repository';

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
    const entity = this.repository.create(data);
    return this.repository.save(entity);
  }

  async update(
    id: string,
    data: Partial<ClientAccountEntity>,
  ): Promise<ClientAccountEntity> {
    await this.repository.update(id, data);
    const updated = await this.repository.findOne({ where: { id } });
    if (!updated) {
      throw new Error(`ClientAccount ${id} not found after update`);
    }
    return updated;
  }

  async delete(id: string): Promise<void> {
    await this.repository.delete(id);
  }
}
