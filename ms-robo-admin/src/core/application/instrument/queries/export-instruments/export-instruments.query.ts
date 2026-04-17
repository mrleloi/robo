import type { GetInstrumentsFilterOptions } from '../get-instruments/get-instruments.query';

export class ExportInstrumentsQuery {
  constructor(
    public readonly format: 'csv' | 'json',
    public readonly filterOptions?: GetInstrumentsFilterOptions | null,
  ) {}
}
