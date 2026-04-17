import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AgentEntity } from '@persistence/entities';
import { AgentRepository } from '../abstracts/organization.repository';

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
    const entity = this.repository.create(data);
    return this.repository.save(entity);
  }

  async update(id: string, data: Partial<AgentEntity>): Promise<AgentEntity> {
    await this.repository.update(id, data);
    const updated = await this.findById(id);
    if (!updated) {
      throw new Error(`Agent ${id} not found after update`);
    }
    return updated;
  }

  async softDelete(id: string): Promise<void> {
    await this.repository.softDelete(id);
  }
}
