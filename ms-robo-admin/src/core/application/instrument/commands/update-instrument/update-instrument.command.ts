import {
  AssetClass,
  Market,
  InstrumentType,
  RiskLevel,
  EntityStatus,
} from '@persistence/entities';

export class UpdateInstrumentCommand {
  constructor(
    public readonly id: string,
    public readonly shortName?: string,
    public readonly name?: string,
    public readonly ticker?: string,
    public readonly isin?: string,
    public readonly currency?: string,
    public readonly size?: number,
    public readonly expiryDate?: Date,
    public readonly assetClass?: AssetClass,
    public readonly market?: Market,
    public readonly productClass?: string,
    public readonly productType?: InstrumentType,
    public readonly sector?: string,
    public readonly riskLevel?: RiskLevel,
    public readonly status?: EntityStatus,
  ) {}
}
