import * as ExcelJS from 'exceljs';

import {
  buildPortfoliosXlsx,
  PortfolioExportRow,
} from '@core/application/portfolio/queries/export-portfolios/xlsx-builder.worker';

// Column positions in the exported sheet.
const COL = {
  riskLevel: 6,
  status: 7,
  primary: 8,
  createdDate: 9,
};

async function readSheet(buffer: ArrayBuffer) {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(buffer);
  const sheet = workbook.getWorksheet('Portfolios');
  if (!sheet) throw new Error('Portfolios sheet missing');
  return sheet;
}

describe('buildPortfoliosXlsx', () => {
  const baseRow: PortfolioExportRow = {
    portfolioId: 'P1',
    portfolioAssigned: 'Alice',
    clientId: 'C1',
    portfolioValuation: 1234.5,
    cashValuation: 100.25,
    riskLevel: 'low',
    status: 'ACTIVE',
    isPrimary: true,
    createdAt: new Date('2025-06-15T10:00:00Z'),
  };

  it('produces a workbook with a Portfolios sheet and one data row', async () => {
    const buffer = await buildPortfoliosXlsx([baseRow]);
    const sheet = await readSheet(buffer);

    expect(sheet.rowCount).toBe(2);
    const headerCell = sheet.getRow(1).getCell(1);
    expect(headerCell.value).toBe('Portfolio ID');
    expect((headerCell.font as any)?.bold).toBe(true);
  });

  it('maps risk level codes to friendly labels', async () => {
    const rows: PortfolioExportRow[] = [
      { ...baseRow, riskLevel: 'low' },
      { ...baseRow, portfolioId: 'P2', riskLevel: 'medium' },
      { ...baseRow, portfolioId: 'P3', riskLevel: 'high' },
      { ...baseRow, portfolioId: 'P4', riskLevel: 'unknown' },
    ];
    const sheet = await readSheet(await buildPortfoliosXlsx(rows));

    expect(sheet.getRow(2).getCell(COL.riskLevel).value).toBe('Conservative');
    expect(sheet.getRow(3).getCell(COL.riskLevel).value).toBe('Moderate');
    expect(sheet.getRow(4).getCell(COL.riskLevel).value).toBe('Aggressive');
    expect(sheet.getRow(5).getCell(COL.riskLevel).value).toBe('unknown');
  });

  it('capitalizes status and formats Primary as Yes/No', async () => {
    const rows: PortfolioExportRow[] = [
      { ...baseRow, status: 'ACTIVE', isPrimary: true },
      { ...baseRow, portfolioId: 'P2', status: 'closed', isPrimary: false },
    ];
    const sheet = await readSheet(await buildPortfoliosXlsx(rows));

    expect(sheet.getRow(2).getCell(COL.status).value).toBe('Active');
    expect(sheet.getRow(2).getCell(COL.primary).value).toBe('Yes');
    expect(sheet.getRow(3).getCell(COL.status).value).toBe('Closed');
    expect(sheet.getRow(3).getCell(COL.primary).value).toBe('No');
  });

  it('formats createdAt as YYYY-MM-DD for Date and string inputs', async () => {
    const rows: PortfolioExportRow[] = [
      { ...baseRow, createdAt: new Date('2025-06-15T10:00:00Z') },
      { ...baseRow, portfolioId: 'P2', createdAt: '2024-01-02T03:04:05Z' },
      { ...baseRow, portfolioId: 'P3', createdAt: '' as any },
    ];
    const sheet = await readSheet(await buildPortfoliosXlsx(rows));

    expect(sheet.getRow(2).getCell(COL.createdDate).value).toBe('2025-06-15');
    expect(sheet.getRow(3).getCell(COL.createdDate).value).toBe('2024-01-02');
    expect(sheet.getRow(4).getCell(COL.createdDate).value).toBeFalsy();
  });

  it('handles empty input (header row only)', async () => {
    const sheet = await readSheet(await buildPortfoliosXlsx([]));
    expect(sheet.rowCount).toBe(1);
  });

  it('returns empty string when capitalizing an empty status', async () => {
    const sheet = await readSheet(
      await buildPortfoliosXlsx([{ ...baseRow, status: '' }]),
    );
    expect(sheet.getRow(2).getCell(COL.status).value).toBeFalsy();
  });
});
