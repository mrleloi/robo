import { describe, expect, it, vi } from 'vitest';

import { withApiLog } from './apiLogger';

describe('withApiLog', () => {
  it('should return the result of the function on success', async () => {
    const result = await withApiLog('Test', () => Promise.resolve('data'));
    expect(result).toBe('data');
  });

  it('should log and rethrow on error', async () => {
    const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const error = new Error('fail');

    await expect(withApiLog('Test action', () => Promise.reject(error))).rejects.toThrow('fail');
    expect(consoleSpy).toHaveBeenCalledWith('Test action failed:', error);

    consoleSpy.mockRestore();
  });
});
