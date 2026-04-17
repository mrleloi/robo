export type AssetClass = 'EQUITY' | 'BOND' | 'REIT' | 'COMMODITY' | 'CASH' | 'ALTERNATIVE';
export type Market = 'US' | 'INTERNATIONAL' | 'EMERGING' | 'DEVELOPED';
export type InstrumentType = 'ETF' | 'MUTUAL_FUND' | 'STOCK' | 'BOND' | 'OPTION' | 'FUTURE';
export type RiskLevel = 'LOW' | 'MEDIUM' | 'HIGH' | 'VERY_HIGH';
export type EntityStatus = 'active' | 'inactive' | 'pending' | 'suspended' | 'closed';

export interface Instrument {
  id: string;
  shortName: string;
  name: string;
  ticker: string | null;
  isin: string | null;
  currency: string | null;
  size: number | null;
  expiryDate: string | null;
  assetClass: AssetClass | null;
  market: Market | null;
  productClass: string | null;
  productType: InstrumentType | null;
  sector: string | null;
  riskLevel: RiskLevel | null;
  status: EntityStatus | null;
  createdAt: string;
  updatedAt: string | null;
}

export interface InstrumentPrice {
  id: string;
  instrumentId: string;
  price: number;
  date: string;
}

export interface InstrumentListParams {
  page?: number;
  limit?: number;
  search?: string;
  assetClass?: AssetClass;
  market?: Market;
  status?: EntityStatus;
  orderBy?: string;
  order?: 'ASC' | 'DESC';
}

export interface PaginatedInstrumentResponse {
  data: Instrument[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface CreateInstrumentDto {
  shortName: string;
  name: string;
  ticker?: string;
  isin?: string;
  currency?: string;
  size?: number;
  expiryDate?: string;
  assetClass?: AssetClass;
  market?: Market;
  productClass?: string;
  productType?: InstrumentType;
  sector?: string;
  riskLevel?: RiskLevel;
  status?: EntityStatus;
}

export type UpdateInstrumentDto = Partial<CreateInstrumentDto>;

export interface BulkImportResult {
  total: number;
  created: number;
  updated: number;
  failed: number;
  errors: Array<{ row: number; error: string }>;
}
