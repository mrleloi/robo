import { PublicHolidayEntity } from '@persistence/entities';

/**
 * Abstract repository for PublicHoliday reference data.
 */
export abstract class PublicHolidayRepository {
  abstract findByYear(
    year: number,
    countryCode?: string,
  ): Promise<PublicHolidayEntity[]>;

  abstract findByDateRange(
    start: Date,
    end: Date,
    countryCode?: string,
  ): Promise<PublicHolidayEntity[]>;

  abstract create(
    data: Partial<PublicHolidayEntity>,
  ): Promise<PublicHolidayEntity>;

  abstract bulkCreate(
    data: Partial<PublicHolidayEntity>[],
  ): Promise<PublicHolidayEntity[]>;
}
