import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Between, Repository } from 'typeorm';
import { PublicHolidayEntity } from '@persistence/entities';
import { PublicHolidayRepository } from '../abstracts/public-holiday.repository';

@Injectable()
export class PublicHolidayRelationalRepository
  implements PublicHolidayRepository
{
  constructor(
    @InjectRepository(PublicHolidayEntity)
    private readonly repository: Repository<PublicHolidayEntity>,
  ) {}

  async findByYear(
    year: number,
    countryCode?: string,
  ): Promise<PublicHolidayEntity[]> {
    const where: Record<string, any> = { year };

    if (countryCode) {
      where.countryCode = countryCode;
    }

    return this.repository.find({
      where,
      order: { date: 'ASC' },
    });
  }

  async findByDateRange(
    start: Date,
    end: Date,
    countryCode?: string,
  ): Promise<PublicHolidayEntity[]> {
    const where: Record<string, any> = {
      date: Between(start, end),
    };

    if (countryCode) {
      where.countryCode = countryCode;
    }

    return this.repository.find({
      where,
      order: { date: 'ASC' },
    });
  }

  async create(
    data: Partial<PublicHolidayEntity>,
  ): Promise<PublicHolidayEntity> {
    const entity = this.repository.create(data);
    return this.repository.save(entity);
  }

  async bulkCreate(
    data: Partial<PublicHolidayEntity>[],
  ): Promise<PublicHolidayEntity[]> {
    const entities = this.repository.create(data);
    return this.repository.save(entities);
  }
}
