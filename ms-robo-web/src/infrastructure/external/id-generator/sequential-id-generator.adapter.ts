import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { ProfileNumberEntity } from '@persistence/entities/system/profile-number.entity';
import type { IdGeneratorPort } from '@core/application/shared/ports/id-generator.port';
import {
  EntityPrefixes,
  type EntityType,
} from '@core/domain/shared/entity-types';

const DEFAULT_NUMBER_LENGTH = 8;

@Injectable()
export class SequentialIdGeneratorAdapter implements IdGeneratorPort {
  constructor(private readonly dataSource: DataSource) {}

  async generate(entityType: string): Promise<string> {
    const prefix = this.getPrefix(entityType);

    return this.dataSource.transaction(async (manager) => {
      // Use pessimistic lock for concurrent safety
      const profileNumber = await manager
        .createQueryBuilder(ProfileNumberEntity, 'pn')
        .setLock('pessimistic_write')
        .where('pn.type = :type AND pn.code = :code', {
          type: entityType,
          code: prefix,
        })
        .getOne();

      let nextNumber: number;

      if (profileNumber) {
        nextNumber = profileNumber.lastNumber + 1;
        await manager.update(
          ProfileNumberEntity,
          { type: entityType, code: prefix },
          {
            lastNumber: nextNumber,
            updatedBy: 'system',
            updatedIp: '127.0.0.1',
          },
        );
      } else {
        // Initialize sequence if not exists
        nextNumber = 1;
        const newProfile = manager.create(ProfileNumberEntity, {
          type: entityType,
          code: prefix,
          prefix: prefix,
          lastNumber: nextNumber,
          length: DEFAULT_NUMBER_LENGTH,
          description: `Auto-numbering sequence for ${entityType}`,
          updatedBy: 'system',
          updatedIp: '127.0.0.1',
        });
        await manager.save(newProfile);
      }

      return this.formatId(prefix, nextNumber);
    });
  }

  async generateBatch(entityType: string, count: number): Promise<string[]> {
    if (count <= 0) {
      return [];
    }

    const prefix = this.getPrefix(entityType);

    return this.dataSource.transaction(async (manager) => {
      // Use pessimistic lock for concurrent safety
      const profileNumber = await manager
        .createQueryBuilder(ProfileNumberEntity, 'pn')
        .setLock('pessimistic_write')
        .where('pn.type = :type AND pn.code = :code', {
          type: entityType,
          code: prefix,
        })
        .getOne();

      let startNumber: number;

      if (profileNumber) {
        startNumber = profileNumber.lastNumber + 1;
        await manager.update(
          ProfileNumberEntity,
          { type: entityType, code: prefix },
          {
            lastNumber: profileNumber.lastNumber + count,
            updatedBy: 'system',
            updatedIp: '127.0.0.1',
          },
        );
      } else {
        // Initialize sequence if not exists
        startNumber = 1;
        const newProfile = manager.create(ProfileNumberEntity, {
          type: entityType,
          code: prefix,
          prefix: prefix,
          lastNumber: count,
          length: DEFAULT_NUMBER_LENGTH,
          description: `Auto-numbering sequence for ${entityType}`,
          updatedBy: 'system',
          updatedIp: '127.0.0.1',
        });
        await manager.save(newProfile);
      }

      // Generate array of IDs
      const ids: string[] = [];
      for (let i = 0; i < count; i++) {
        ids.push(this.formatId(prefix, startNumber + i));
      }

      return ids;
    });
  }

  private getPrefix(entityType: string): string {
    const prefix = EntityPrefixes[entityType as EntityType];
    if (!prefix) {
      throw new Error(`Unknown entity type: ${entityType}`);
    }
    return prefix;
  }

  private formatId(prefix: string, number: number): string {
    const paddedNumber = number.toString().padStart(DEFAULT_NUMBER_LENGTH, '0');
    return `${prefix}-${paddedNumber}`;
  }
}
