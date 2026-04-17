import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { FieldPropertyEntity } from '@persistence/entities';
import { FieldPropertyRepository } from '../abstracts/field-property.repository';

@Injectable()
export class FieldPropertyRelationalRepository
  implements FieldPropertyRepository
{
  constructor(
    @InjectRepository(FieldPropertyEntity)
    private readonly repository: Repository<FieldPropertyEntity>,
  ) {}

  async findById(id: string): Promise<FieldPropertyEntity | null> {
    return this.repository.findOne({
      where: { id },
    });
  }

  async findByType(type: string): Promise<FieldPropertyEntity[]> {
    return this.repository.find({
      where: { type },
      order: { sequence: 'ASC', value: 'ASC' },
    });
  }

  async findByTypeAndValue(
    type: string,
    value: string,
  ): Promise<FieldPropertyEntity | null> {
    return this.repository.findOne({
      where: { type, value },
    });
  }

  async findDefault(type: string): Promise<FieldPropertyEntity | null> {
    return this.repository.findOne({
      where: { type, isDefault: true },
    });
  }

  async findAll(): Promise<FieldPropertyEntity[]> {
    return this.repository.find({
      where: {},
      order: { type: 'ASC', sequence: 'ASC' },
    });
  }

  async create(
    data: Partial<FieldPropertyEntity>,
  ): Promise<FieldPropertyEntity> {
    const entity = this.repository.create(data);
    return this.repository.save(entity);
  }

  async update(
    id: string,
    data: Partial<FieldPropertyEntity>,
  ): Promise<FieldPropertyEntity> {
    await this.repository.update(id, data);
    const updated = await this.findById(id);
    if (!updated) {
      throw new Error(`FieldProperty ${id} not found after update`);
    }
    return updated;
  }

  async delete(id: string): Promise<void> {
    await this.repository.delete(id);
  }

  async softDelete(id: string): Promise<void> {
    await this.repository.softDelete(id);
  }
}
