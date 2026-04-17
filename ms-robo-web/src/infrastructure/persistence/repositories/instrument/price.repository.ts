import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between } from 'typeorm';
import { PriceEntity } from '@persistence/entities';
import { PriceRepository } from '../abstracts/instrument.repository';
import {
  createEntity,
  createEntities,
  updateAndReloadEntity,
} from '../shared/base-repository.utils';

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
    return createEntity(this.repository, data);
  }

  async createMany(data: Partial<PriceEntity>[]): Promise<PriceEntity[]> {
    return createEntities(this.repository, data);
  }

  async update(id: string, data: Partial<PriceEntity>): Promise<PriceEntity> {
    return updateAndReloadEntity(
      this.repository,
      id,
      data,
      (id) => this.repository.findOne({ where: { id } }),
      'Price',
    );
  }
}
