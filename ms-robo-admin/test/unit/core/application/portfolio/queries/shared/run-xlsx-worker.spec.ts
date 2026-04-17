import { EventEmitter } from 'events';

const workerState: {
  lastInstance?: FakeWorker;
  lastArgs?: { path: string; data: unknown };
} = {};

class FakeWorker extends EventEmitter {
  terminate = jest.fn();
  constructor(path: string, opts: { workerData: unknown }) {
    super();
    workerState.lastInstance = this;
    workerState.lastArgs = { path, data: opts.workerData };
  }
}

jest.mock('worker_threads', () => ({
  Worker: jest
    .fn()
    .mockImplementation(
      (path: string, opts: { workerData: unknown }) =>
        new FakeWorker(path, opts),
    ),
}));

import { runXlsxBuilderWorker } from '@core/application/portfolio/queries/shared/run-xlsx-worker';

describe('runXlsxBuilderWorker', () => {
  it('resolves with a Buffer when the worker posts a result', async () => {
    const rows = [{ a: 1 }];
    const promise = runXlsxBuilderWorker('/some/worker.js', rows);

    const payload = new Uint8Array([1, 2, 3]).buffer;
    workerState.lastInstance!.emit('message', payload);

    const buffer = await promise;
    expect(Buffer.isBuffer(buffer)).toBe(true);
    expect(workerState.lastInstance!.terminate).toHaveBeenCalled();
    expect(workerState.lastArgs!.path).toBe('/some/worker.js');
    expect(workerState.lastArgs!.data).toEqual({ rows });
  });

  it('rejects when the worker message contains an error payload', async () => {
    const promise = runXlsxBuilderWorker('/x.js', []);
    workerState.lastInstance!.emit('message', { error: 'boom' });
    await expect(promise).rejects.toThrow('boom');
    expect(workerState.lastInstance!.terminate).toHaveBeenCalled();
  });

  it('rejects when the worker emits an error event', async () => {
    const promise = runXlsxBuilderWorker('/x.js', []);
    workerState.lastInstance!.emit('error', new Error('crashed'));
    await expect(promise).rejects.toThrow('crashed');
    expect(workerState.lastInstance!.terminate).toHaveBeenCalled();
  });
});
