import type { IPaginationOptions } from '@shared/types/pagination.type';
import type { AssetClass, Market, EntityStatus } from '@persistence/entities';

export interface GetInstrumentsFilterOptions {
  assetClass?: AssetClass;
  market?: Market;
  status?: EntityStatus;
  search?: string;
}

export interface GetInstrumentsSortOptions {
  orderBy: string;
  order: 'ASC' | 'DESC';
}

export class GetInstrumentsQuery {
  constructor(
    public readonly paginationOptions: IPaginationOptions,
    public readonly filterOptions?: GetInstrumentsFilterOptions | null,
    public readonly sortOptions?: GetInstrumentsSortOptions | null,
  ) {}
}
