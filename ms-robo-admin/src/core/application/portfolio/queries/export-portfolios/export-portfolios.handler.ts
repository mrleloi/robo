import * as path from 'path';

import { Inject, Injectable, Logger } from '@nestjs/common';
import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';

import {
  PortfolioExportRow,
  PortfolioPort,
} from '@core/application/portfolio-request/ports';
import { PORTFOLIO_REPOSITORY } from '@shared/constants/injection-tokens';
import { ExportLimitExceededError } from '@core/domain/portfolio/errors/export-limit-exceeded.error';

import { runXlsxBuilderWorker } from '../shared/run-xlsx-worker';
import { ExportPortfoliosQuery } from './export-portfolios.query';
import { ExportPortfoliosResult } from './export-portfolios.result';

const MAX_EXPORT_ROWS = 10000;

@Injectable()
@QueryHandler(ExportPortfoliosQuery)
export class ExportPortfoliosHandler
  implements IQueryHandler<ExportPortfoliosQuery, ExportPortfoliosResult>
{
  private readonly logger = new Logger(ExportPortfoliosHandler.name);

  constructor(
    @Inject(PORTFOLIO_REPOSITORY)
    private readonly portfolioRepository: PortfolioPort,
  ) {}

  async execute(
    _query: ExportPortfoliosQuery,
  ): Promise<ExportPortfoliosResult> {
    const rows: PortfolioExportRow[] =
      await this.portfolioRepository.findAllForExport();

    if (rows.length > MAX_EXPORT_ROWS) {
      throw new ExportLimitExceededError(rows.length, MAX_EXPORT_ROWS);
    }

    const workerPath = path.join(__dirname, 'xlsx-builder.worker.js');
    const buffer = await runXlsxBuilderWorker(workerPath, rows);

    const now = new Date();
    const datePart = now.toISOString().substring(0, 10);
    const timePart =
      String(now.getHours()).padStart(2, '0') +
      String(now.getMinutes()).padStart(2, '0');
    const filename = `portfolios_export_${datePart}_${timePart}.xlsx`;

    this.logger.log(
      `Portfolio export completed — rows=${rows.length}, filename=${filename}`,
    );

    return { buffer, filename };
  }
}
