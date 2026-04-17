import { Injectable, NotFoundException } from '@nestjs/common';
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { UpdateInstrumentCommand } from './update-instrument.command';
import { InstrumentRepository } from '@persistence/repositories/abstracts';
import { InstrumentValidationService } from '@core/domain/instrument/services';
import type { InstrumentEntity } from '@persistence/entities';

@Injectable()
@CommandHandler(UpdateInstrumentCommand)
export class UpdateInstrumentHandler
  implements ICommandHandler<UpdateInstrumentCommand, InstrumentEntity>
{
  constructor(
    private readonly instrumentRepository: InstrumentRepository,
    private readonly validationService: InstrumentValidationService,
  ) {}

  async execute(command: UpdateInstrumentCommand): Promise<InstrumentEntity> {
    const existing = await this.instrumentRepository.findById(command.id);

    if (!existing) {
      throw new NotFoundException(`Instrument with ID ${command.id} not found`);
    }

    await this.validateIdentifierChangeIfNeeded(command, existing);

    const updateData = this.buildUpdateData(command);

    return this.instrumentRepository.update(command.id, updateData);
  }

  private async validateIdentifierChangeIfNeeded(
    command: UpdateInstrumentCommand,
    existing: InstrumentEntity,
  ): Promise<void> {
    const tickerChanged =
      command.ticker !== undefined && command.ticker !== existing.ticker;
    const isinChanged =
      command.isin !== undefined && command.isin !== existing.isin;

    if (!tickerChanged && !isinChanged) {
      return;
    }

    const relatedCounts = await this.instrumentRepository.hasRelatedRecords(
      command.id,
    );
    this.validationService.validateCanUpdateIdentifiers(
      existing.ticker,
      command.ticker,
      existing.isin,
      command.isin,
      relatedCounts,
    );
  }

  private buildUpdateData(
    command: UpdateInstrumentCommand,
  ): Partial<InstrumentEntity> {
    const updatableFields = [
      'shortName',
      'name',
      'ticker',
      'isin',
      'currency',
      'size',
      'expiryDate',
      'assetClass',
      'market',
      'productClass',
      'productType',
      'sector',
      'riskLevel',
      'status',
    ] as const;

    return updatableFields.reduce<Partial<InstrumentEntity>>((data, field) => {
      if (command[field] !== undefined) {
        (data as any)[field] = command[field];
      }
      return data;
    }, {});
  }
}
