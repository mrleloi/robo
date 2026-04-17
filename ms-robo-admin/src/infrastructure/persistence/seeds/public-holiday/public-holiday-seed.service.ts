import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PublicHolidayEntity } from '@persistence/entities';
import { publicHolidaySeedData } from './public-holiday-seed.data';

@Injectable()
export class PublicHolidaySeedService {
  constructor(
    @InjectRepository(PublicHolidayEntity)
    private readonly repository: Repository<PublicHolidayEntity>,
  ) {}

  /**
   * Seed Singapore public holidays for 2025-2026.
   * Uses deterministic IDs (PH-SG-YYYY-NNN) so re-running is safe.
   */
  async run() {
    console.log('  Seeding public holidays (SG 2025-2026)...');

    let created = 0;
    let skipped = 0;

    for (let i = 0; i < publicHolidaySeedData.length; i++) {
      const data = publicHolidaySeedData[i];
      const id = `PH-SG-${data.year}-${String(i + 1).padStart(3, '0')}`;

      const existing = await this.repository.findOne({
        where: { id },
      });

      if (!existing) {
        const holiday = this.repository.create({
          id,
          date: new Date(data.date),
          name: data.name,
          countryCode: 'SG',
          year: data.year,
        });

        await this.repository.save(holiday);
        created++;
      } else {
        skipped++;
      }
    }

    console.log(
      `    Public holidays: ${created} created, ${skipped} skipped (already exist)`,
    );
  }

  async clear() {
    console.log('  Clearing public holidays...');
    await this.repository.createQueryBuilder().delete().execute();
    console.log('    Public holidays cleared');
  }
}
