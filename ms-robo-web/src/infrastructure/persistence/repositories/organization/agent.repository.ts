import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AgentEntity } from '@persistence/entities';
import { AgentRepository } from '../abstracts/organization.repository';
import {
  createEntity,
  updateAndReloadEntity,
} from '../shared/base-repository.utils';

@Injectable()
export class AgentRelationalRepository implements AgentRepository {
  constructor(
    @InjectRepository(AgentEntity)
    private readonly repository: Repository<AgentEntity>,
  ) {}

  async findById(id: string): Promise<AgentEntity | null> {
    return this.repository.findOne({
      where: { id },
      relations: ['branch'],
    });
  }

  async findByName(name: string): Promise<AgentEntity | null> {
    return this.repository.findOne({
      where: { name },
    });
  }

  async findByBranch(branchId: string): Promise<AgentEntity[]> {
    return this.repository.find({
      where: { branchId },
      order: { name: 'ASC' },
    });
  }

  async findByUser(userId: string): Promise<AgentEntity | null> {
    return this.repository.findOne({
      where: { userId },
    });
  }

  async findAll(): Promise<AgentEntity[]> {
    return this.repository.find({
      where: {},
      relations: ['branch'],
      order: { name: 'ASC' },
    });
  }

  async create(data: Partial<AgentEntity>): Promise<AgentEntity> {
    return createEntity(this.repository, data);
  }

  async update(id: string, data: Partial<AgentEntity>): Promise<AgentEntity> {
    return updateAndReloadEntity(
      this.repository,
      id,
      data,
      (id) => this.findById(id),
      'Agent',
    );
  }

  async softDelete(id: string): Promise<void> {
    await this.repository.softDelete(id);
  }
}
