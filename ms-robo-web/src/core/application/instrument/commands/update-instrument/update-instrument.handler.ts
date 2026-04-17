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

    await this.validateIdentifierChange(command, existing);

    const updateData = this.buildUpdateData(command);

    return this.instrumentRepository.update(command.id, updateData);
  }

  private async validateIdentifierChange(
    command: UpdateInstrumentCommand,
    existing: InstrumentEntity,
  ): Promise<void> {
    const isIdentifierChange =
      (command.ticker !== undefined && command.ticker !== existing.ticker) ||
      (command.isin !== undefined && command.isin !== existing.isin);

    if (!isIdentifierChange) return;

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

    const updateData: Partial<InstrumentEntity> = {};
    for (const field of updatableFields) {
      if (command[field] !== undefined) {
        (updateData as any)[field] = command[field];
      }
    }
    return updateData;
  }
}
