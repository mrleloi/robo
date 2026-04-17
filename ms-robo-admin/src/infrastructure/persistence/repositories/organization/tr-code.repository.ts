import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { TrCodeEntity } from '@persistence/entities';
import { TrCodeRepository } from '../abstracts/tr-code.repository';

@Injectable()
export class TrCodeRelationalRepository implements TrCodeRepository {
  constructor(
    @InjectRepository(TrCodeEntity)
    private readonly repository: Repository<TrCodeEntity>,
  ) {}

  async findById(id: string): Promise<TrCodeEntity | null> {
    return this.repository.findOne({
      where: { id },
      relations: ['agent'],
    });
  }

  async findByAgentId(agentId: string): Promise<TrCodeEntity[]> {
    return this.repository.find({
      where: { agentId },
      relations: ['trCodeAccounts'],
      order: { code: 'ASC' },
    });
  }

  async findByCode(code: string): Promise<TrCodeEntity | null> {
    return this.repository.findOne({
      where: { code },
      relations: ['agent'],
    });
  }

  async create(data: Partial<TrCodeEntity>): Promise<TrCodeEntity> {
    const entity = this.repository.create(data);
    return this.repository.save(entity);
  }

  async update(id: string, data: Partial<TrCodeEntity>): Promise<TrCodeEntity> {
    await this.repository.update(id, data);
    const updated = await this.findById(id);
    if (!updated) {
      throw new Error(`TrCode ${id} not found after update`);
    }
    return updated;
  }

  async delete(id: string): Promise<void> {
    await this.repository.delete(id);
  }
}
