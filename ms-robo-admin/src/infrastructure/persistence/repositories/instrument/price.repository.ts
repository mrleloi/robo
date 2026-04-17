import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between } from 'typeorm';
import { PriceEntity } from '@persistence/entities';
import { PriceRepository } from '../abstracts/instrument.repository';

@Injectable()
export class PriceRelationalRepository implements PriceRepository {
  constructor(
    @InjectRepository(PriceEntity)
    private readonly repository: Repository<PriceEntity>,
  ) {}

  async findByInstrumentAndDate(
    instrumentId: string,
    tradeDate: Date,
  ): Promise<PriceEntity | null> {
    return this.repository.findOne({
      where: { instrumentId, tradeDate },
    });
  }

  async findLatestByInstrument(
    instrumentId: string,
  ): Promise<PriceEntity | null> {
    return this.repository.findOne({
      where: { instrumentId },
      order: { tradeDate: 'DESC' },
    });
  }

  async findByInstrumentDateRange(
    instrumentId: string,
    fromDate: Date,
    toDate: Date,
  ): Promise<PriceEntity[]> {
    return this.repository.find({
      where: {
        instrumentId,
        tradeDate: Between(fromDate, toDate),
      },
      order: { tradeDate: 'ASC' },
    });
  }

  async create(data: Partial<PriceEntity>): Promise<PriceEntity> {
    const entity = this.repository.create(data);
    return this.repository.save(entity);
  }

  async createMany(data: Partial<PriceEntity>[]): Promise<PriceEntity[]> {
    const entities = this.repository.create(data);
    return this.repository.save(entities);
  }

  async update(id: string, data: Partial<PriceEntity>): Promise<PriceEntity> {
    await this.repository.update(id, data);
    const updated = await this.repository.findOne({ where: { id } });
    if (!updated) {
      throw new Error(`Price ${id} not found after update`);
    }
    return updated;
  }
}
