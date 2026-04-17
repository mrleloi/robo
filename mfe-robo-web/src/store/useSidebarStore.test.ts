import { act } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';

import { useSidebarStore } from './useSidebarStore';

describe('useSidebarStore', () => {
  beforeEach(() => {
    useSidebarStore.setState({ isSidebarOpen: false });
  });

  describe('initial state', () => {
    it('should have sidebar closed by default', () => {
      expect(useSidebarStore.getState().isSidebarOpen).toBe(false);
    });
  });

  describe('toggleSidebar', () => {
    it('should open sidebar when closed', () => {
      expect(useSidebarStore.getState().isSidebarOpen).toBe(false);

      act(() => {
        useSidebarStore.getState().toggleSidebar();
      });

      expect(useSidebarStore.getState().isSidebarOpen).toBe(true);
    });

    it('should close sidebar when open', () => {
      useSidebarStore.setState({ isSidebarOpen: true });

      act(() => {
        useSidebarStore.getState().toggleSidebar();
      });

      expect(useSidebarStore.getState().isSidebarOpen).toBe(false);
    });

    it('should toggle multiple times', () => {
      expect(useSidebarStore.getState().isSidebarOpen).toBe(false);

      act(() => {
        useSidebarStore.getState().toggleSidebar();
      });
      expect(useSidebarStore.getState().isSidebarOpen).toBe(true);

      act(() => {
        useSidebarStore.getState().toggleSidebar();
      });
      expect(useSidebarStore.getState().isSidebarOpen).toBe(false);

      act(() => {
        useSidebarStore.getState().toggleSidebar();
      });
      expect(useSidebarStore.getState().isSidebarOpen).toBe(true);
    });
  });

  describe('closeSidebar', () => {
    it('should close sidebar when open', () => {
      useSidebarStore.setState({ isSidebarOpen: true });

      act(() => {
        useSidebarStore.getState().closeSidebar();
      });

      expect(useSidebarStore.getState().isSidebarOpen).toBe(false);
    });

    it('should keep sidebar closed when already closed', () => {
      expect(useSidebarStore.getState().isSidebarOpen).toBe(false);

      act(() => {
        useSidebarStore.getState().closeSidebar();
      });

      expect(useSidebarStore.getState().isSidebarOpen).toBe(false);
    });
  });
});
