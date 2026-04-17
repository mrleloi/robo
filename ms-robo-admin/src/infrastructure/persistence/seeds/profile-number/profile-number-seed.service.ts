import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ProfileNumberEntity } from '@persistence/entities/system/profile-number.entity';
import { profileNumberSeedData } from './profile-number-seed.data';

@Injectable()
export class ProfileNumberSeedService {
  constructor(
    @InjectRepository(ProfileNumberEntity)
    private readonly profileNumberRepository: Repository<ProfileNumberEntity>,
  ) {}

  async run() {
    console.log('🌱 Seeding profile numbers (ID sequences)...');

    let created = 0;
    let skipped = 0;

    for (const seedData of profileNumberSeedData) {
      const existing = await this.profileNumberRepository.findOne({
        where: { type: seedData.type, code: seedData.code },
      });

      if (!existing) {
        const profileNumber = this.profileNumberRepository.create({
          ...seedData,
          updatedBy: 'system',
          updatedIp: '127.0.0.1',
        });

        await this.profileNumberRepository.save(profileNumber);
        created++;
      } else {
        skipped++;
      }
    }

    console.log('  📊 ID sequences seeded:');
    for (const data of profileNumberSeedData) {
      console.log(`     - ${data.type}: ${data.prefix}-XXXXXXXX`);
    }

    console.log(
      `✨ Profile number seeding completed! Created: ${created}, Skipped: ${skipped}`,
    );
  }

  /**
   * Clear all profile number data for refresh seeding
   */
  async clear() {
    console.log('  Clearing profile number data...');

    await this.profileNumberRepository.createQueryBuilder().delete().execute();
    console.log('    Cleared profile numbers');
  }
}
