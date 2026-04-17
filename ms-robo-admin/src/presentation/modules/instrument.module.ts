import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';

// Controllers
import { InstrumentController } from '@presentation/http/instrument/controllers';

// Domain Services
import { InstrumentValidationService } from '@core/domain/instrument/services';

// Command Handlers
import { CreateInstrumentHandler } from '@core/application/instrument/commands/create-instrument/create-instrument.handler';
import { UpdateInstrumentHandler } from '@core/application/instrument/commands/update-instrument/update-instrument.handler';
import { DeleteInstrumentHandler } from '@core/application/instrument/commands/delete-instrument/delete-instrument.handler';
import { BulkImportInstrumentsHandler } from '@core/application/instrument/commands/bulk-import-instruments/bulk-import-instruments.handler';

// Query Handlers
import { GetInstrumentHandler } from '@core/application/instrument/queries/get-instrument/get-instrument.handler';
import { GetInstrumentsHandler } from '@core/application/instrument/queries/get-instruments/get-instruments.handler';
import { ExportInstrumentsHandler } from '@core/application/instrument/queries/export-instruments/export-instruments.handler';

const DomainServices = [InstrumentValidationService];

const CommandHandlers = [
  CreateInstrumentHandler,
  UpdateInstrumentHandler,
  DeleteInstrumentHandler,
  BulkImportInstrumentsHandler,
];

const QueryHandlers = [
  GetInstrumentHandler,
  GetInstrumentsHandler,
  ExportInstrumentsHandler,
];

@Module({
  imports: [CqrsModule],
  controllers: [InstrumentController],
  providers: [...DomainServices, ...CommandHandlers, ...QueryHandlers],
  exports: [...DomainServices, ...CommandHandlers, ...QueryHandlers],
})
export class InstrumentModule {}
