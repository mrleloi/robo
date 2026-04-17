jest.mock('worker_threads', () => ({
  parentPort: { postMessage: jest.fn() },
  workerData: { rows: [{ id: 1 }, { id: 2 }] },
}));

import { parentPort } from 'worker_threads';
import { runXlsxWorker } from '@core/application/portfolio/queries/shared/xlsx-worker.utils';

const postMessage = parentPort!.postMessage as jest.Mock;

describe('runXlsxWorker', () => {
  beforeEach(() => postMessage.mockReset());

  it('calls the build function with workerData rows and posts the buffer', async () => {
    const result = new Uint8Array([9, 9]).buffer;
    const build = jest.fn().mockResolvedValue(result);

    runXlsxWorker(build);
    await new Promise((r) => setImmediate(r));

    expect(build).toHaveBeenCalledWith([{ id: 1 }, { id: 2 }]);
    expect(postMessage).toHaveBeenCalledWith(result);
  });

  it('posts an error message when build rejects with an Error', async () => {
    const build = jest.fn().mockRejectedValue(new Error('build failed'));

    runXlsxWorker(build);
    await new Promise((r) => setImmediate(r));

    expect(postMessage).toHaveBeenCalledWith({ error: 'build failed' });
  });

  it('posts a generic message when build rejects with a non-Error', async () => {
    const build = jest.fn().mockRejectedValue('string reason');

    runXlsxWorker(build);
    await new Promise((r) => setImmediate(r));

    expect(postMessage).toHaveBeenCalledWith({ error: 'Unknown worker error' });
  });
});
