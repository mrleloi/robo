import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CompanyEntity } from '@persistence/entities';
import { CompanyRepository } from '../abstracts/organization.repository';

@Injectable()
export class CompanyRelationalRepository implements CompanyRepository {
  constructor(
    @InjectRepository(CompanyEntity)
    private readonly repository: Repository<CompanyEntity>,
  ) {}

  async findById(id: string): Promise<CompanyEntity | null> {
    return this.repository.findOne({
      where: { id },
    });
  }

  async findByName(name: string): Promise<CompanyEntity | null> {
    return this.repository.findOne({
      where: { name },
    });
  }

  async findAll(): Promise<CompanyEntity[]> {
    return this.repository.find({
      where: {},
      order: { name: 'ASC' },
    });
  }

  async create(data: Partial<CompanyEntity>): Promise<CompanyEntity> {
    const entity = this.repository.create(data);
    return this.repository.save(entity);
  }

  async update(
    id: string,
    data: Partial<CompanyEntity>,
  ): Promise<CompanyEntity> {
    await this.repository.update(id, data);
    const updated = await this.findById(id);
    if (!updated) {
      throw new Error(`Company ${id} not found after update`);
    }
    return updated;
  }

  async softDelete(id: string): Promise<void> {
    await this.repository.softDelete(id);
  }
}
