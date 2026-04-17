import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { SystemParameterEntity } from '@persistence/entities';
import { SystemParameterRepository } from '../abstracts/system-parameter.repository';
import {
  createEntity,
  updateAndReloadEntity,
} from '../shared/base-repository.utils';

@Injectable()
export class SystemParameterRelationalRepository
  implements SystemParameterRepository
{
  constructor(
    @InjectRepository(SystemParameterEntity)
    private readonly repository: Repository<SystemParameterEntity>,
  ) {}

  async findById(id: string): Promise<SystemParameterEntity | null> {
    return this.repository.findOne({
      where: { id },
    });
  }

  async findByTypeAndCode(
    type: string,
    code: string,
    companyId?: string,
    branchId?: string,
  ): Promise<SystemParameterEntity | null> {
    const query = this.repository
      .createQueryBuilder('param')
      .where('param.type = :type', { type })
      .andWhere('param.code = :code', { code })
      .andWhere('param.edFlag = true');

    if (companyId) {
      query.andWhere('param.companyId = :companyId', { companyId });
    }
    if (branchId) {
      query.andWhere('param.branchId = :branchId', { branchId });
    }

    return query.getOne();
  }

  async findByType(type: string): Promise<SystemParameterEntity[]> {
    return this.repository.find({
      where: { type },
      order: { code: 'ASC' },
    });
  }

  async getValue(
    type: string,
    code: string,
    companyId?: string,
    branchId?: string,
  ): Promise<string | null> {
    const param = await this.findByTypeAndCode(type, code, companyId, branchId);
    return param?.value ?? null;
  }

  async findAll(): Promise<SystemParameterEntity[]> {
    return this.repository.find({
      where: {},
      order: { type: 'ASC', code: 'ASC' },
    });
  }

  async create(
    data: Partial<SystemParameterEntity>,
  ): Promise<SystemParameterEntity> {
    return createEntity(this.repository, data);
  }

  async update(
    id: string,
    data: Partial<SystemParameterEntity>,
  ): Promise<SystemParameterEntity> {
    return updateAndReloadEntity(
      this.repository,
      id,
      data,
      (id) => this.findById(id),
      'SystemParameter',
    );
  }

  async delete(id: string): Promise<void> {
    await this.repository.delete(id);
  }
}
