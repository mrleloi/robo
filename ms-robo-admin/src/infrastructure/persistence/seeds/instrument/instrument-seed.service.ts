import { Inject, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { InstrumentEntity } from '@persistence/entities';
import { EntityStatus } from '@persistence/entities/enums/common.enum';
import { instrumentSeedData } from './instrument-seed.data';
import { ID_GENERATOR } from '@shared/constants/injection-tokens';
import type { IdGeneratorPort } from '@core/application/shared/ports/id-generator.port';
import { EntityTypes } from '@core/domain/shared/entity-types';

@Injectable()
export class InstrumentSeedService {
  constructor(
    @InjectRepository(InstrumentEntity)
    private readonly instrumentRepository: Repository<InstrumentEntity>,
    @Inject(ID_GENERATOR)
    private readonly idGenerator: IdGeneratorPort,
  ) {}

  /**
   * Seed instruments (financial securities).
   * Checks for existing instruments by ISIN to avoid duplicates.
   */
  async run() {
    console.log('  Seeding instruments...');

    const count = await this.instrumentRepository.count();

    if (count > 0) {
      console.log('  Instruments already exist. Skipping instrument seeding.');
      return;
    }

    for (const instrumentData of instrumentSeedData) {
      const existingInstrument = await this.instrumentRepository.findOne({
        where: { isin: instrumentData.isin },
      });

      if (!existingInstrument) {
        const id = await this.idGenerator.generate(EntityTypes.INSTRUMENT);

        const instrument = this.instrumentRepository.create({
          id,
          isin: instrumentData.isin,
          name: instrumentData.name,
          shortName: instrumentData.shortName,
          ticker: instrumentData.ticker,
          assetClass: instrumentData.assetClass,
          market: instrumentData.market,
          productType: instrumentData.productType,
          currency: instrumentData.currency,
          riskLevel: instrumentData.riskLevel,
          status: EntityStatus.ACTIVE,
        });

        await this.instrumentRepository.save(instrument);
        console.log(
          `    Created instrument: ${id} - ${instrumentData.shortName} (${instrumentData.isin})`,
        );
      } else {
        console.log(
          `    Instrument already exists: ${instrumentData.shortName}`,
        );
      }
    }

    console.log('  Instrument seeding completed!');
  }

  /**
   * Clear all instrument data for refresh seeding.
   */
  async clear() {
    console.log('  Clearing instruments...');
    await this.instrumentRepository.createQueryBuilder().delete().execute();
    console.log('    Cleared instruments');
  }
}
