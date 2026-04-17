import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

export interface TrClient {
  userId: string;
  accountId: string;
  accountName: string;
  clientName: string;
  username: string;
}

interface ClientStore {
  selectedClient: TrClient | null;
  clients: TrClient[];
  setSelectedClient: (client: TrClient | null) => void;
  setClients: (clients: TrClient[]) => void;
  clear: () => void;
}

export const useClientStore = create<ClientStore>()(
  persist(
    (set) => ({
      selectedClient: null,
      clients: [],
      setSelectedClient: (client) => set({ selectedClient: client }),
      setClients: (clients) => set({ clients }),
      clear: () => set({ selectedClient: null, clients: [] }),
    }),
    {
      name: 'portal-client-storage',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        selectedClient: state.selectedClient,
      }),
    },
  ),
);
