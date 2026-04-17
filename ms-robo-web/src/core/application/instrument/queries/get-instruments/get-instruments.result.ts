import type { InstrumentEntity } from '@persistence/entities';

export interface GetInstrumentsResult {
  data: InstrumentEntity[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}
