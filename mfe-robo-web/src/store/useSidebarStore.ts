import { create } from 'zustand';

interface SidebarStore {
  isSidebarOpen: boolean;
  isDesktopOpen: boolean;
  toggleSidebar: () => void;
  closeSidebar: () => void;
  toggleDesktopSidebar: () => void;
}

export const useSidebarStore = create<SidebarStore>((set) => ({
  isSidebarOpen: false,
  isDesktopOpen: true,
  toggleSidebar: () => set((state) => ({ isSidebarOpen: !state.isSidebarOpen })),
  closeSidebar: () => set({ isSidebarOpen: false }),
  toggleDesktopSidebar: () => set((state) => ({ isDesktopOpen: !state.isDesktopOpen })),
}));
