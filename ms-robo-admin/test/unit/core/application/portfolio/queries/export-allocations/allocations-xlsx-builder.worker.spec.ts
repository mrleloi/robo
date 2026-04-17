import * as ExcelJS from 'exceljs';

import {
  AllocationWorkerRow,
  buildAllocationsXlsx,
} from '@core/application/portfolio/queries/export-allocations/allocations-xlsx-builder.worker';

const COL = {
  qty: 5,
  price: 6,
  holdingValue: 7,
  actualPct: 8,
  targetPct: 9,
};

async function readSheet(buffer: ArrayBuffer) {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(buffer);
  const sheet = workbook.getWorksheet('Holdings & Targets');
  if (!sheet) throw new Error('Holdings & Targets sheet missing');
  return sheet;
}

describe('buildAllocationsXlsx', () => {
  const baseRow: AllocationWorkerRow = {
    portfolioId: 'P1',
    clientId: 'C1',
    productId: 'PROD-1',
    instrumentName: 'Acme Fund',
    qty: 10,
    price: 20,
    holdingValue: 200,
    targetPct: 50,
    actualPct: 50,
    rowType: 'holding',
  };

  it('writes a Holdings & Targets sheet with styled header', async () => {
    const sheet = await readSheet(await buildAllocationsXlsx([baseRow]));

    expect(sheet.rowCount).toBe(2);
    const headerCell = sheet.getRow(1).getCell(1);
    expect(headerCell.value).toBe('Portfolio ID');
    expect((headerCell.font as any)?.bold).toBe(true);
    expect((headerCell.alignment as any)?.horizontal).toBe('center');
  });

  it('coerces null qty / price / targetPct / actualPct to 0', async () => {
    const row: AllocationWorkerRow = {
      ...baseRow,
      qty: null,
      price: null,
      targetPct: null,
      actualPct: 0,
    };
    const sheet = await readSheet(await buildAllocationsXlsx([row]));

    expect(sheet.getRow(2).getCell(COL.qty).value).toBe(0);
    expect(sheet.getRow(2).getCell(COL.price).value).toBe(0);
    expect(sheet.getRow(2).getCell(COL.targetPct).value).toBe(0);
    expect(sheet.getRow(2).getCell(COL.actualPct).value).toBe(0);
  });

  it('passes through numeric values unchanged', async () => {
    const sheet = await readSheet(await buildAllocationsXlsx([baseRow]));
    expect(sheet.getRow(2).getCell(COL.holdingValue).value).toBe(200);
    expect(sheet.getRow(2).getCell(COL.actualPct).value).toBe(50);
  });

  it('handles empty input (header row only)', async () => {
    const sheet = await readSheet(await buildAllocationsXlsx([]));
    expect(sheet.rowCount).toBe(1);
  });
});
