/**
 * Worker Thread — XLSX Builder for Portfolio Allocations Export (Button 2)
 *
 * Runs in a separate V8 isolate. Receives plain JSON rows via `workerData`,
 * builds the "Holdings & Targets" worksheet, and posts the ArrayBuffer back.
 *
 * Do not import NestJS/TypeORM/domain code here — workers run standalone.
 */

import * as ExcelJS from 'exceljs';

import { runXlsxWorker, styleHeaderRow } from '../shared/xlsx-worker.utils';

export interface AllocationWorkerRow {
  portfolioId: string;
  clientId: string;
  productId: string;
  instrumentName: string;
  qty: number | null;
  price: number | null;
  holdingValue: number;
  targetPct: number | null;
  actualPct: number;
  rowType: 'holding' | 'cash' | 'target_only';
}

export async function buildAllocationsXlsx(
  rows: AllocationWorkerRow[],
): Promise<ArrayBuffer> {
  const workbook = new ExcelJS.Workbook();
  const worksheet = workbook.addWorksheet('Holdings & Targets');

  worksheet.columns = [
    { header: 'Portfolio ID', key: 'portfolioId', width: 18 },
    { header: 'Client ID', key: 'clientId', width: 18 },
    { header: 'Product ID', key: 'productId', width: 20 },
    { header: 'Instrument Name', key: 'instrumentName', width: 30 },
    { header: 'Qty', key: 'qty', width: 14, style: { numFmt: '#,##0.00' } },
    { header: 'Price', key: 'price', width: 14, style: { numFmt: '#,##0.00' } },
    {
      header: 'Holding Value',
      key: 'holdingValue',
      width: 18,
      style: { numFmt: '#,##0.00' },
    },
    {
      header: '% Allocation (Actual)',
      key: 'actualPct',
      width: 20,
      style: { numFmt: '0.00' },
    },
    {
      header: '% Target Allocation',
      key: 'targetPct',
      width: 20,
      style: { numFmt: '0.00' },
    },
  ];

  styleHeaderRow(worksheet);

  for (const row of rows) {
    worksheet.addRow({
      portfolioId: row.portfolioId,
      clientId: row.clientId,
      productId: row.productId,
      instrumentName: row.instrumentName,
      qty: Number(row.qty ?? 0),
      price: Number(row.price ?? 0),
      holdingValue: Number(row.holdingValue ?? 0),
      actualPct: Number(row.actualPct ?? 0),
      targetPct: Number(row.targetPct ?? 0),
    });
  }

  return workbook.xlsx.writeBuffer();
}

runXlsxWorker(buildAllocationsXlsx);
