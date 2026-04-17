/**
 * Worker Thread — XLSX Builder for Portfolio Export (Button 1)
 *
 * Runs in a separate V8 isolate. Receives plain JSON rows via `workerData`,
 * builds an XLSX workbook using ExcelJS, and posts the resulting ArrayBuffer
 * back to the main thread.
 *
 * Do not import NestJS/TypeORM/domain code here — workers run standalone.
 */

import * as ExcelJS from 'exceljs';

import { runXlsxWorker, styleHeaderRow } from '../shared/xlsx-worker.utils';

export interface PortfolioExportRow {
  portfolioId: string;
  portfolioAssigned: string;
  clientId: string;
  portfolioValuation: number;
  cashValuation: number;
  riskLevel: string;
  status: string;
  isPrimary: boolean;
  createdAt: string | Date;
}

const RISK_LEVEL_LABELS: Record<string, string> = {
  low: 'Conservative',
  medium: 'Moderate',
  high: 'Aggressive',
};

function capitalize(value: string): string {
  if (!value) return value;
  return value.charAt(0).toUpperCase() + value.slice(1).toLowerCase();
}

function formatDate(value: string | Date): string {
  if (!value) return '';
  if (value instanceof Date) {
    return value.toISOString().substring(0, 10);
  }
  return String(value).substring(0, 10);
}

export async function buildPortfoliosXlsx(
  rows: PortfolioExportRow[],
): Promise<ArrayBuffer> {
  const workbook = new ExcelJS.Workbook();
  const worksheet = workbook.addWorksheet('Portfolios');

  worksheet.columns = [
    { header: 'Portfolio ID', key: 'portfolioId', width: 18 },
    { header: 'Portfolio Assigned', key: 'portfolioAssigned', width: 25 },
    { header: 'Client ID', key: 'clientId', width: 18 },
    {
      header: 'Portfolio Valuation',
      key: 'portfolioValuation',
      width: 22,
      style: { numFmt: '#,##0.00' },
    },
    {
      header: 'Cash Valuation',
      key: 'cashValuation',
      width: 18,
      style: { numFmt: '#,##0.00' },
    },
    { header: 'Risk Level', key: 'riskLevel', width: 14 },
    { header: 'Status', key: 'status', width: 14 },
    { header: 'Primary', key: 'primary', width: 10 },
    { header: 'Created Date', key: 'createdDate', width: 14 },
  ];

  styleHeaderRow(worksheet);

  for (const row of rows) {
    worksheet.addRow({
      portfolioId: row.portfolioId,
      portfolioAssigned: row.portfolioAssigned,
      clientId: row.clientId,
      portfolioValuation: Number(row.portfolioValuation ?? 0),
      cashValuation: Number(row.cashValuation ?? 0),
      riskLevel: RISK_LEVEL_LABELS[row.riskLevel] ?? row.riskLevel,
      status: capitalize(row.status),
      primary: row.isPrimary ? 'Yes' : 'No',
      createdDate: formatDate(row.createdAt),
    });
  }

  return workbook.xlsx.writeBuffer();
}

runXlsxWorker(buildPortfoliosXlsx);
