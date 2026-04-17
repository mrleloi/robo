import { runXlsxBuilderWorker } from '@core/application/portfolio/queries/shared/run-xlsx-worker';
import { ExportPortfoliosHandler } from '@core/application/portfolio/queries/export-portfolios/export-portfolios.handler';
import { ExportPortfoliosQuery } from '@core/application/portfolio/queries/export-portfolios/export-portfolios.query';
import { ExportLimitExceededError } from '@core/domain/portfolio/errors/export-limit-exceeded.error';
import { createMockPortfolioRepository } from '@test/helpers';

jest.mock('@core/application/portfolio/queries/shared/run-xlsx-worker');

describe('ExportPortfoliosHandler', () => {
  let handler: ExportPortfoliosHandler;
  let portfolioRepository: ReturnType<typeof createMockPortfolioRepository>;
  const mockedRunner = runXlsxBuilderWorker as jest.MockedFunction<
    typeof runXlsxBuilderWorker
  >;

  beforeEach(() => {
    portfolioRepository = createMockPortfolioRepository();
    handler = new ExportPortfoliosHandler(portfolioRepository);
    mockedRunner.mockReset();
    mockedRunner.mockResolvedValue(Buffer.from('xlsx-bytes'));
  });

  it('returns buffer and timestamped filename for normal exports', async () => {
    portfolioRepository.findAllForExport.mockResolvedValue([
      { portfolioId: 'P1' } as any,
      { portfolioId: 'P2' } as any,
    ]);

    const result = await handler.execute(new ExportPortfoliosQuery());

    expect(result.buffer).toBeInstanceOf(Buffer);
    expect(result.filename).toMatch(
      /^portfolios_export_\d{4}-\d{2}-\d{2}_\d{4}\.xlsx$/,
    );
    expect(mockedRunner).toHaveBeenCalledTimes(1);
    const [workerPath, rows] = mockedRunner.mock.calls[0];
    expect(workerPath).toMatch(/xlsx-builder\.worker\.js$/);
    expect(rows).toHaveLength(2);
  });

  it('throws ExportLimitExceededError when rows exceed 10000', async () => {
    const oversized = Array.from({ length: 10001 }, (_, i) => ({
      portfolioId: `P${i}`,
    })) as any;
    portfolioRepository.findAllForExport.mockResolvedValue(oversized);

    await expect(handler.execute(new ExportPortfoliosQuery())).rejects.toThrow(
      ExportLimitExceededError,
    );
    expect(mockedRunner).not.toHaveBeenCalled();
  });

  it('allows exactly 10000 rows through the worker', async () => {
    const rows = Array.from({ length: 10000 }, (_, i) => ({
      portfolioId: `P${i}`,
    })) as any;
    portfolioRepository.findAllForExport.mockResolvedValue(rows);

    await handler.execute(new ExportPortfoliosQuery());

    expect(mockedRunner).toHaveBeenCalledTimes(1);
  });

  it('propagates worker errors', async () => {
    portfolioRepository.findAllForExport.mockResolvedValue([]);
    mockedRunner.mockRejectedValueOnce(new Error('worker failed'));

    await expect(handler.execute(new ExportPortfoliosQuery())).rejects.toThrow(
      'worker failed',
    );
  });
});
