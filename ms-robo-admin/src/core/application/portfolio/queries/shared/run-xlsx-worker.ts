import { Worker } from 'worker_threads';

/**
 * Spawn a worker_threads worker that builds an XLSX, await its single
 * message, and return the resulting Buffer. Errors are propagated as
 * rejected promises; the worker is terminated either way.
 */
export function runXlsxBuilderWorker<TRow>(
  workerPath: string,
  rows: TRow[],
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const worker = new Worker(workerPath, { workerData: { rows } });

    worker.on('message', (result) => {
      if (result?.error) {
        reject(new Error(result.error));
      } else {
        resolve(Buffer.from(result));
      }
      worker.terminate();
    });

    worker.on('error', (err) => {
      reject(err);
      worker.terminate();
    });
  });
}
