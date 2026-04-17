import * as path from 'path';

import { Inject, Injectable, Logger } from '@nestjs/common';
import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';

import {
  PortfolioAllocationExportRow,
  PortfolioPort,
} from '@core/application/portfolio-request/ports';
import { PORTFOLIO_REPOSITORY } from '@shared/constants/injection-tokens';
import { ExportLimitExceededError } from '@core/domain/portfolio/errors/export-limit-exceeded.error';

import { runXlsxBuilderWorker } from '../shared/run-xlsx-worker';
import { ExportAllocationsQuery } from './export-allocations.query';
import { ExportAllocationsResult } from './export-allocations.result';

const MAX_EXPORT_ROWS = 10000;

export interface AllocationWorkerRow extends PortfolioAllocationExportRow {
  actualPct: number;
}

@Injectable()
@QueryHandler(ExportAllocationsQuery)
export class ExportAllocationsHandler
  implements IQueryHandler<ExportAllocationsQuery, ExportAllocationsResult>
{
  private readonly logger = new Logger(ExportAllocationsHandler.name);

  constructor(
    @Inject(PORTFOLIO_REPOSITORY)
    private readonly portfolioRepository: PortfolioPort,
  ) {}

  async execute(
    _query: ExportAllocationsQuery,
  ): Promise<ExportAllocationsResult> {
    const rows = await this.portfolioRepository.findAllForAllocationExport();

    if (rows.length > MAX_EXPORT_ROWS) {
      throw new ExportLimitExceededError(rows.length, MAX_EXPORT_ROWS);
    }

    const enriched = this.computeActualAllocation(rows);
    const workerPath = path.join(
      __dirname,
      'allocations-xlsx-builder.worker.js',
    );
    const buffer = await runXlsxBuilderWorker(workerPath, enriched);

    const now = new Date();
    const datePart = now.toISOString().substring(0, 10);
    const timePart =
      String(now.getHours()).padStart(2, '0') +
      String(now.getMinutes()).padStart(2, '0');
    const filename = `portfolio_allocations_export_${datePart}_${timePart}.xlsx`;

    this.logger.log(
      `Portfolio allocations export completed — rows=${rows.length}, filename=${filename}`,
    );

    return { buffer, filename };
  }

  /**
   * Compute % actual allocation per row = row.holdingValue / sum(holdingValue) within the portfolio.
   * target_only rows contribute 0 to both numerator and denominator so they don't dilute real positions.
   */
  private computeActualAllocation(
    rows: PortfolioAllocationExportRow[],
  ): AllocationWorkerRow[] {
    const totals = new Map<string, number>();
    for (const row of rows) {
      if (row.rowType === 'target_only') continue;
      totals.set(
        row.portfolioId,
        (totals.get(row.portfolioId) ?? 0) + (row.holdingValue ?? 0),
      );
    }

    return rows.map((row) => {
      const total = totals.get(row.portfolioId) ?? 0;
      const actualPct =
        total > 0 && row.rowType !== 'target_only'
          ? (row.holdingValue / total) * 100
          : 0;
      return { ...row, actualPct };
    });
  }
}
