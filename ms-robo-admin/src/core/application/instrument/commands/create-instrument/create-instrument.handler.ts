import { Inject, Injectable } from '@nestjs/common';
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { CreateInstrumentCommand } from './create-instrument.command';
import { ID_GENERATOR } from '@shared/constants/injection-tokens';
import { InstrumentRepository } from '@persistence/repositories/abstracts';
import { IdGeneratorPort } from '@core/application/shared/ports/id-generator.port';
import { EntityTypes } from '@core/domain/shared/entity-types';
import { EntityStatus, type InstrumentEntity } from '@persistence/entities';

@Injectable()
@CommandHandler(CreateInstrumentCommand)
export class CreateInstrumentHandler
  implements ICommandHandler<CreateInstrumentCommand, InstrumentEntity>
{
  constructor(
    private readonly instrumentRepository: InstrumentRepository,
    @Inject(ID_GENERATOR)
    private readonly idGenerator: IdGeneratorPort,
  ) {}

  async execute(command: CreateInstrumentCommand): Promise<InstrumentEntity> {
    const id = await this.idGenerator.generate(EntityTypes.INSTRUMENT);

    return this.instrumentRepository.create({
      id,
      shortName: command.shortName,
      name: command.name,
      ticker: command.ticker,
      isin: command.isin,
      currency: command.currency,
      size: command.size,
      expiryDate: command.expiryDate,
      assetClass: command.assetClass,
      market: command.market,
      productClass: command.productClass,
      productType: command.productType,
      sector: command.sector,
      riskLevel: command.riskLevel,
      status: command.status ?? EntityStatus.ACTIVE,
    });
  }
}
