export interface InstrumentImportRow {
  shortName: string;
  name: string;
  ticker?: string;
  isin?: string;
  currency?: string;
  size?: number;
  expiryDate?: string;
  assetClass?: string;
  market?: string;
  productClass?: string;
  productType?: string;
  sector?: string;
  riskLevel?: string;
  status?: string;
}

export class BulkImportInstrumentsCommand {
  constructor(
    public readonly instruments: InstrumentImportRow[],
    public readonly mode: 'create' | 'upsert' = 'create',
  ) {}
}
