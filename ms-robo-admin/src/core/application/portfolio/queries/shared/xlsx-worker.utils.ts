/**
 * Shared utilities for XLSX export workers.
 *
 * Worker files must stay standalone (no NestJS/TypeORM imports), so this
 * module only depends on ExcelJS and worker_threads.
 */

import { parentPort, workerData } from 'worker_threads';
import type * as ExcelJS from 'exceljs';

export function styleHeaderRow(worksheet: ExcelJS.Worksheet): void {
  const headerRow = worksheet.getRow(1);
  const columnCount = worksheet.columns.length;
  for (let col = 1; col <= columnCount; col++) {
    const cell = headerRow.getCell(col);
    cell.font = { bold: true, color: { argb: 'FFFFFFFF' } };
    cell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FF4472C4' },
    };
    cell.alignment = { vertical: 'middle', horizontal: 'center' };
  }
}

export function runXlsxWorker<TRow>(
  build: (rows: TRow[]) => Promise<ArrayBuffer>,
): void {
  if (!parentPort) return;
  const port = parentPort;
  (async () => {
    try {
      const { rows } = workerData as { rows: TRow[] };
      const buffer = await build(rows);
      port.postMessage(buffer);
    } catch (error: unknown) {
      const message =
        error instanceof Error ? error.message : 'Unknown worker error';
      port.postMessage({ error: message });
    }
  })();
}
