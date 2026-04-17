import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { BranchEntity } from '@persistence/entities';
import { BranchRepository } from '../abstracts/organization.repository';

@Injectable()
export class BranchRelationalRepository implements BranchRepository {
  constructor(
    @InjectRepository(BranchEntity)
    private readonly repository: Repository<BranchEntity>,
  ) {}

  async findById(id: string): Promise<BranchEntity | null> {
    return this.repository.findOne({
      where: { id },
      relations: ['company'],
    });
  }

  async findByName(name: string): Promise<BranchEntity | null> {
    return this.repository.findOne({
      where: { name },
    });
  }

  async findByCompany(companyId: string): Promise<BranchEntity[]> {
    return this.repository.find({
      where: { companyId },
      order: { name: 'ASC' },
    });
  }

  async findAll(): Promise<BranchEntity[]> {
    return this.repository.find({
      where: {},
      relations: ['company'],
      order: { name: 'ASC' },
    });
  }

  async create(data: Partial<BranchEntity>): Promise<BranchEntity> {
    const entity = this.repository.create(data);
    return this.repository.save(entity);
  }

  async update(id: string, data: Partial<BranchEntity>): Promise<BranchEntity> {
    await this.repository.update(id, data);
    const updated = await this.findById(id);
    if (!updated) {
      throw new Error(`Branch ${id} not found after update`);
    }
    return updated;
  }

  async softDelete(id: string): Promise<void> {
    await this.repository.softDelete(id);
  }
}
