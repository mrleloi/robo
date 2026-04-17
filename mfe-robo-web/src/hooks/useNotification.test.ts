import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { useNotification } from './useNotification';

describe('useNotification', () => {
  it('should have initial state with isOpen false', () => {
    const { result } = renderHook(() => useNotification());

    expect(result.current.notification.isOpen).toBe(false);
    expect(result.current.notification.message).toBe('');
  });

  it('should show notification with message', () => {
    const { result } = renderHook(() => useNotification());

    act(() => {
      result.current.showNotification('Test message');
    });

    expect(result.current.notification.isOpen).toBe(true);
    expect(result.current.notification.message).toBe('Test message');
    expect(result.current.notification.title).toBeUndefined();
  });

  it('should show notification with message and title', () => {
    const { result } = renderHook(() => useNotification());

    act(() => {
      result.current.showNotification('Test message', 'Test Title');
    });

    expect(result.current.notification.isOpen).toBe(true);
    expect(result.current.notification.message).toBe('Test message');
    expect(result.current.notification.title).toBe('Test Title');
  });

  it('should show notification with message, title, and confirmText', () => {
    const { result } = renderHook(() => useNotification());

    act(() => {
      result.current.showNotification('Test message', 'Test Title', 'OK');
    });

    expect(result.current.notification.isOpen).toBe(true);
    expect(result.current.notification.message).toBe('Test message');
    expect(result.current.notification.title).toBe('Test Title');
    expect(result.current.notification.confirmText).toBe('OK');
  });

  it('should close notification', () => {
    const { result } = renderHook(() => useNotification());

    act(() => {
      result.current.showNotification('Test message');
    });

    expect(result.current.notification.isOpen).toBe(true);

    act(() => {
      result.current.closeNotification();
    });

    expect(result.current.notification.isOpen).toBe(false);
    expect(result.current.notification.message).toBe('');
  });
});
