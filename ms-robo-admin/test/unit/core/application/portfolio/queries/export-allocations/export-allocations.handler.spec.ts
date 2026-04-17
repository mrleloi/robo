import { runXlsxBuilderWorker } from '@core/application/portfolio/queries/shared/run-xlsx-worker';
import { ExportAllocationsHandler } from '@core/application/portfolio/queries/export-allocations/export-allocations.handler';
import { ExportAllocationsQuery } from '@core/application/portfolio/queries/export-allocations/export-allocations.query';
import { ExportLimitExceededError } from '@core/domain/portfolio/errors/export-limit-exceeded.error';
import { createMockPortfolioRepository } from '@test/helpers';

jest.mock('@core/application/portfolio/queries/shared/run-xlsx-worker');

type Row = {
  portfolioId: string;
  holdingValue: number;
  rowType: 'holding' | 'cash' | 'target_only';
};

describe('ExportAllocationsHandler', () => {
  let handler: ExportAllocationsHandler;
  let portfolioRepository: ReturnType<typeof createMockPortfolioRepository>;
  const mockedRunner = runXlsxBuilderWorker as jest.MockedFunction<
    typeof runXlsxBuilderWorker
  >;

  beforeEach(() => {
    portfolioRepository = createMockPortfolioRepository();
    handler = new ExportAllocationsHandler(portfolioRepository);
    mockedRunner.mockReset();
    mockedRunner.mockResolvedValue(Buffer.from('xlsx-bytes'));
  });

  it('returns buffer and timestamped filename for normal exports', async () => {
    portfolioRepository.findAllForAllocationExport.mockResolvedValue([
      { portfolioId: 'P1', holdingValue: 100, rowType: 'holding' } as any,
    ]);

    const result = await handler.execute(new ExportAllocationsQuery());

    expect(result.buffer).toBeInstanceOf(Buffer);
    expect(result.filename).toMatch(
      /^portfolio_allocations_export_\d{4}-\d{2}-\d{2}_\d{4}\.xlsx$/,
    );
    const [workerPath] = mockedRunner.mock.calls[0];
    expect(workerPath).toMatch(/allocations-xlsx-builder\.worker\.js$/);
  });

  it('throws ExportLimitExceededError when rows exceed 10000', async () => {
    const oversized = Array.from({ length: 10001 }, (_, i) => ({
      portfolioId: `P${i}`,
      holdingValue: 0,
      rowType: 'holding',
    })) as any;
    portfolioRepository.findAllForAllocationExport.mockResolvedValue(oversized);

    await expect(handler.execute(new ExportAllocationsQuery())).rejects.toThrow(
      ExportLimitExceededError,
    );
    expect(mockedRunner).not.toHaveBeenCalled();
  });

  it('computes actualPct as holdingValue / portfolio total * 100', async () => {
    const rows: Row[] = [
      { portfolioId: 'P1', holdingValue: 300, rowType: 'holding' },
      { portfolioId: 'P1', holdingValue: 700, rowType: 'holding' },
      { portfolioId: 'P2', holdingValue: 50, rowType: 'cash' },
      { portfolioId: 'P2', holdingValue: 150, rowType: 'holding' },
    ];
    portfolioRepository.findAllForAllocationExport.mockResolvedValue(
      rows as any,
    );

    await handler.execute(new ExportAllocationsQuery());

    const enriched = mockedRunner.mock.calls[0][1] as any[];
    expect(enriched[0].actualPct).toBeCloseTo(30);
    expect(enriched[1].actualPct).toBeCloseTo(70);
    expect(enriched[2].actualPct).toBeCloseTo(25);
    expect(enriched[3].actualPct).toBeCloseTo(75);
  });

  it('sets actualPct to 0 for target_only rows and excludes them from totals', async () => {
    const rows: Row[] = [
      { portfolioId: 'P1', holdingValue: 0, rowType: 'target_only' },
      { portfolioId: 'P1', holdingValue: 200, rowType: 'holding' },
    ];
    portfolioRepository.findAllForAllocationExport.mockResolvedValue(
      rows as any,
    );

    await handler.execute(new ExportAllocationsQuery());

    const enriched = mockedRunner.mock.calls[0][1] as any[];
    expect(enriched[0].actualPct).toBe(0);
    expect(enriched[1].actualPct).toBeCloseTo(100);
  });

  it('sets actualPct to 0 when portfolio total is 0', async () => {
    const rows: Row[] = [
      { portfolioId: 'P1', holdingValue: 0, rowType: 'holding' },
    ];
    portfolioRepository.findAllForAllocationExport.mockResolvedValue(
      rows as any,
    );

    await handler.execute(new ExportAllocationsQuery());

    const enriched = mockedRunner.mock.calls[0][1] as any[];
    expect(enriched[0].actualPct).toBe(0);
  });

  it('handles null holdingValue as 0 in aggregation', async () => {
    const rows = [
      { portfolioId: 'P1', holdingValue: null, rowType: 'holding' },
      { portfolioId: 'P1', holdingValue: 100, rowType: 'holding' },
    ];
    portfolioRepository.findAllForAllocationExport.mockResolvedValue(
      rows as any,
    );

    await handler.execute(new ExportAllocationsQuery());

    const enriched = mockedRunner.mock.calls[0][1] as any[];
    expect(enriched[1].actualPct).toBeCloseTo(100);
  });
});
