import { Injectable } from '@nestjs/common';
import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { GetInstrumentQuery } from './get-instrument.query';
import { InstrumentRepository } from '@persistence/repositories/abstracts';
import type { InstrumentEntity } from '@persistence/entities';

@Injectable()
@QueryHandler(GetInstrumentQuery)
export class GetInstrumentHandler
  implements IQueryHandler<GetInstrumentQuery, InstrumentEntity | null>
{
  constructor(private readonly instrumentRepository: InstrumentRepository) {}

  async execute(query: GetInstrumentQuery): Promise<InstrumentEntity | null> {
    return this.instrumentRepository.findById(query.id);
  }
}
