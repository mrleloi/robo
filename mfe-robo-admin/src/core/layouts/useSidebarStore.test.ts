import { describe, expect, it } from 'vitest';

import { useSidebarStore } from './useSidebarStore';

describe('useSidebarStore', () => {
  it('starts with sidebar closed', () => {
    expect(useSidebarStore.getState().isSidebarOpen).toBe(false);
  });

  it('toggleSidebar opens and closes', () => {
    useSidebarStore.getState().toggleSidebar();
    expect(useSidebarStore.getState().isSidebarOpen).toBe(true);

    useSidebarStore.getState().toggleSidebar();
    expect(useSidebarStore.getState().isSidebarOpen).toBe(false);
  });

  it('closeSidebar closes the sidebar', () => {
    useSidebarStore.setState({ isSidebarOpen: true });
    useSidebarStore.getState().closeSidebar();
    expect(useSidebarStore.getState().isSidebarOpen).toBe(false);
  });
});
