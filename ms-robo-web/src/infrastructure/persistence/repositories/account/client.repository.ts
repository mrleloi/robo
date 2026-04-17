import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ClientEntity } from '@persistence/entities';
import { ClientRepository } from '../abstracts/account.repository';
import {
  createEntity,
  updateAndReloadEntity,
} from '../shared/base-repository.utils';

@Injectable()
export class ClientRelationalRepository implements ClientRepository {
  constructor(
    @InjectRepository(ClientEntity)
    private readonly repository: Repository<ClientEntity>,
  ) {}

  async findById(id: string): Promise<ClientEntity | null> {
    return this.repository.findOne({
      where: { id },
    });
  }

  async findByName(name: string): Promise<ClientEntity | null> {
    return this.repository.findOne({
      where: { name },
    });
  }

  async findByNric(nric: string): Promise<ClientEntity | null> {
    return this.repository.findOne({
      where: { nric },
    });
  }

  async findByUser(userId: string): Promise<ClientEntity | null> {
    return this.repository.findOne({
      where: { userId },
    });
  }

  async findAll(options?: {
    skip?: number;
    take?: number;
  }): Promise<ClientEntity[]> {
    return this.repository.find({
      order: { name: 'ASC' },
      skip: options?.skip,
      take: options?.take,
    });
  }

  async create(data: Partial<ClientEntity>): Promise<ClientEntity> {
    return createEntity(this.repository, data);
  }

  async update(id: string, data: Partial<ClientEntity>): Promise<ClientEntity> {
    return updateAndReloadEntity(
      this.repository,
      id,
      data,
      (id) => this.findById(id),
      'Client',
    );
  }

  async softDelete(id: string): Promise<void> {
    await this.repository.softDelete(id);
  }
}
