import { Injectable } from '@nestjs/common';
import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { ExportInstrumentsQuery } from './export-instruments.query';
import { ExportInstrumentsResult } from './export-instruments.result';
import { InstrumentRepository } from '@persistence/repositories/abstracts';
import type { InstrumentEntity } from '@persistence/entities';

@Injectable()
@QueryHandler(ExportInstrumentsQuery)
export class ExportInstrumentsHandler
  implements IQueryHandler<ExportInstrumentsQuery, ExportInstrumentsResult>
{
  constructor(private readonly instrumentRepository: InstrumentRepository) {}

  async execute(
    query: ExportInstrumentsQuery,
  ): Promise<ExportInstrumentsResult> {
    const instruments = await this.instrumentRepository.findAll({
      assetClass: query.filterOptions?.assetClass,
      market: query.filterOptions?.market,
    });

    const timestamp = new Date().toISOString().split('T')[0];

    if (query.format === 'json') {
      return {
        data: JSON.stringify(this.mapToExportData(instruments), null, 2),
        filename: `instruments-${timestamp}.json`,
        contentType: 'application/json',
      };
    }

    return {
      data: this.toCsv(instruments),
      filename: `instruments-${timestamp}.csv`,
      contentType: 'text/csv',
    };
  }

  private mapToExportData(instruments: InstrumentEntity[]) {
    return instruments.map((instrument) => ({
      id: instrument.id,
      shortName: instrument.shortName,
      name: instrument.name,
      ticker: instrument.ticker,
      isin: instrument.isin,
      currency: instrument.currency,
      size: instrument.size,
      expiryDate: instrument.expiryDate?.toISOString().split('T')[0],
      assetClass: instrument.assetClass,
      market: instrument.market,
      productClass: instrument.productClass,
      productType: instrument.productType,
      sector: instrument.sector,
      riskLevel: instrument.riskLevel,
      status: instrument.status,
      createdAt: instrument.createdAt?.toISOString(),
      updatedAt: instrument.updatedAt?.toISOString(),
    }));
  }

  private toCsv(instruments: InstrumentEntity[]): string {
    const headers = [
      'id',
      'shortName',
      'name',
      'ticker',
      'isin',
      'currency',
      'size',
      'expiryDate',
      'assetClass',
      'market',
      'productClass',
      'productType',
      'sector',
      'riskLevel',
      'status',
      'createdAt',
      'updatedAt',
    ];

    const rows = instruments.map((instrument) => [
      this.escapeCsv(instrument.id),
      this.escapeCsv(instrument.shortName),
      this.escapeCsv(instrument.name),
      this.escapeCsv(instrument.ticker),
      this.escapeCsv(instrument.isin),
      this.escapeCsv(instrument.currency),
      instrument.size?.toString() ?? '',
      instrument.expiryDate?.toISOString().split('T')[0] ?? '',
      this.escapeCsv(instrument.assetClass),
      this.escapeCsv(instrument.market),
      this.escapeCsv(instrument.productClass),
      this.escapeCsv(instrument.productType),
      this.escapeCsv(instrument.sector),
      this.escapeCsv(instrument.riskLevel),
      this.escapeCsv(instrument.status),
      instrument.createdAt?.toISOString() ?? '',
      instrument.updatedAt?.toISOString() ?? '',
    ]);

    return [headers.join(','), ...rows.map((row) => row.join(','))].join('\n');
  }

  private escapeCsv(value: string | null | undefined): string {
    if (value === null || value === undefined) {
      return '';
    }
    if (value.includes(',') || value.includes('"') || value.includes('\n')) {
      return `"${value.replace(/"/g, '""')}"`;
    }
    return value;
  }
}
