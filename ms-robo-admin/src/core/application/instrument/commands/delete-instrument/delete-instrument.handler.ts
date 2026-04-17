import { Injectable, NotFoundException } from '@nestjs/common';
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { DeleteInstrumentCommand } from './delete-instrument.command';
import { InstrumentRepository } from '@persistence/repositories/abstracts';
import { InstrumentValidationService } from '@core/domain/instrument/services';

@Injectable()
@CommandHandler(DeleteInstrumentCommand)
export class DeleteInstrumentHandler
  implements ICommandHandler<DeleteInstrumentCommand, void>
{
  constructor(
    private readonly instrumentRepository: InstrumentRepository,
    private readonly validationService: InstrumentValidationService,
  ) {}

  async execute(command: DeleteInstrumentCommand): Promise<void> {
    const existing = await this.instrumentRepository.findById(command.id);

    if (!existing) {
      throw new NotFoundException(`Instrument with ID ${command.id} not found`);
    }

    // Check for related records before deletion
    const relatedCounts = await this.instrumentRepository.hasRelatedRecords(
      command.id,
    );
    this.validationService.validateCanDelete(relatedCounts);

    await this.instrumentRepository.softDelete(command.id);
  }
}
