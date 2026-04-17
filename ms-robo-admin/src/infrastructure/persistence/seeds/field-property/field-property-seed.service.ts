import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { FieldPropertyEntity } from '@persistence/entities';
import { fieldPropertySeedData } from './field-property.data';

@Injectable()
export class FieldPropertySeedService {
  constructor(
    @InjectRepository(FieldPropertyEntity)
    private readonly fieldPropertyRepository: Repository<FieldPropertyEntity>,
  ) {}

  async run() {
    console.log('🌱 Seeding field properties (lookup tables)...');

    let created = 0;
    let skipped = 0;

    for (const propertyData of fieldPropertySeedData) {
      const existingProperty = await this.fieldPropertyRepository.findOne({
        where: { type: propertyData.type, value: propertyData.value },
      });

      if (!existingProperty) {
        const property = this.fieldPropertyRepository.create({
          ...propertyData,
          updatedBy: 'system',
          updatedIp: '127.0.0.1',
        });

        await this.fieldPropertyRepository.save(property);
        created++;
      } else {
        skipped++;
      }
    }

    // Group by type for summary
    const typeGroups = fieldPropertySeedData.reduce(
      (acc, item) => {
        acc[item.type] = (acc[item.type] ?? 0) + 1;
        return acc;
      },
      {} as Record<string, number>,
    );

    console.log('  📊 Field property types seeded:');
    for (const [type, count] of Object.entries(typeGroups).sort()) {
      console.log(`     - ${type}: ${count} values`);
    }

    console.log(
      `✨ Field property seeding completed! Created: ${created}, Skipped: ${skipped}`,
    );
  }

  /**
   * Clear all field property data for refresh seeding
   */
  async clear() {
    console.log('  Clearing field property data...');

    await this.fieldPropertyRepository.createQueryBuilder().delete().execute();
    console.log('    Cleared field properties');
  }
}
