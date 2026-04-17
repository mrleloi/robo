import { DomainException } from '@shared/exceptions';

export class InstrumentNotFoundError extends DomainException {
  constructor(instrumentId: string) {
    super(`Instrument '${instrumentId}' not found`, 'INSTRUMENT_NOT_FOUND');
  }
}

export class InstrumentInUseError extends DomainException {
  constructor(action: 'delete' | 'update', details: string) {
    super(`Cannot ${action} instrument. ${details}`, 'INSTRUMENT_IN_USE');
  }
}
