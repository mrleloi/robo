import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';

// Domain Services
import { InstrumentValidationService } from '@core/domain/instrument/services';

// Query Handlers (read-only for client)
import { GetInstrumentHandler } from '@core/application/instrument/queries/get-instrument/get-instrument.handler';
import { GetInstrumentsHandler } from '@core/application/instrument/queries/get-instruments/get-instruments.handler';

const DomainServices = [InstrumentValidationService];

const QueryHandlers = [GetInstrumentHandler, GetInstrumentsHandler];

/**
 * Instrument Module
 *
 * Provides read-only instrument data for client API.
 * Note: CRUD operations are in robo-admin-api.
 */
@Module({
  imports: [CqrsModule],
  controllers: [],
  providers: [...DomainServices, ...QueryHandlers],
  exports: [...DomainServices, ...QueryHandlers],
})
export class InstrumentModule {}
