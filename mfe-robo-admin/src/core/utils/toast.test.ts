import { toast } from 'sonner';
import { describe, expect, it, vi } from 'vitest';

import { showError, showSuccess } from './toast';

vi.mock('sonner', () => ({
  toast: {
    success: vi.fn(),
    error: vi.fn(),
  },
}));

describe('toast utils', () => {
  it('showSuccess calls toast.success', () => {
    showSuccess('Done!');
    expect(toast.success).toHaveBeenCalledWith('Done!');
  });

  it('showError calls toast.error with Error message', () => {
    showError(new Error('Something went wrong'));
    expect(toast.error).toHaveBeenCalledWith('Something went wrong');
  });

  it('showError calls toast.error with fallback for non-Error', () => {
    showError('unknown');
    expect(toast.error).toHaveBeenCalledWith('An unexpected error occurred');
  });
});
