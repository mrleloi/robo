import { EntityTypes, EntityPrefixes } from '@core/domain/shared/entity-types';

interface ProfileNumberSeedData {
  type: string;
  code: string;
  prefix: string;
  description: string;
  lastNumber: number;
  length: number;
}

/**
 * Seed data for profile_numbers table.
 * Each entity type needs a sequence record for ID generation.
 */
export const profileNumberSeedData: ProfileNumberSeedData[] = Object.entries(
  EntityTypes,
).map(([, type]) => ({
  type,
  code: EntityPrefixes[type],
  prefix: EntityPrefixes[type],
  description: `Auto-numbering sequence for ${type} entity`,
  lastNumber: 0,
  length: 8,
}));
