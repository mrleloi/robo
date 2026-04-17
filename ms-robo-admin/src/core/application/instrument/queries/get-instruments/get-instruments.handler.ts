import { Injectable } from '@nestjs/common';
import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { GetInstrumentsQuery } from './get-instruments.query';
import { GetInstrumentsResult } from './get-instruments.result';
import { InstrumentRepository } from '@persistence/repositories/abstracts';

@Injectable()
@QueryHandler(GetInstrumentsQuery)
export class GetInstrumentsHandler
  implements IQueryHandler<GetInstrumentsQuery, GetInstrumentsResult>
{
  constructor(private readonly instrumentRepository: InstrumentRepository) {}

  async execute(query: GetInstrumentsQuery): Promise<GetInstrumentsResult> {
    const {
      paginationOptions,
      filterOptions,
      sortOptions: _sortOptions,
    } = query;

    const page = paginationOptions.page ?? 1;
    const limit = paginationOptions.limit ?? 10;
    const skip = (page - 1) * limit;

    const [data, total] = await Promise.all([
      this.instrumentRepository.findAll({
        skip,
        take: limit,
        assetClass: filterOptions?.assetClass,
        market: filterOptions?.market,
        status: filterOptions?.status,
        search: filterOptions?.search,
      }),
      this.instrumentRepository.count({
        assetClass: filterOptions?.assetClass,
        market: filterOptions?.market,
        status: filterOptions?.status,
        search: filterOptions?.search,
      }),
    ]);

    return {
      data,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }
}
