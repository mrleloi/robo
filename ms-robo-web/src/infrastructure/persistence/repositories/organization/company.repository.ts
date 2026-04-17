import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CompanyEntity } from '@persistence/entities';
import { CompanyRepository } from '../abstracts/organization.repository';
import {
  createEntity,
  updateAndReloadEntity,
} from '../shared/base-repository.utils';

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
    return createEntity(this.repository, data);
  }

  async update(
    id: string,
    data: Partial<CompanyEntity>,
  ): Promise<CompanyEntity> {
    return updateAndReloadEntity(
      this.repository,
      id,
      data,
      (id) => this.findById(id),
      'Company',
    );
  }

  async softDelete(id: string): Promise<void> {
    await this.repository.softDelete(id);
  }
}
