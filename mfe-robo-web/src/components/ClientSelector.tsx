import { useCallback, useEffect, useRef, useState } from 'react';

import { useClientStore, type TrClient } from '@/store/useClientStore';
import { useQueryClient } from '@tanstack/react-query';

import { useTrAccounts } from '@/hooks/tr/useTrAccounts';

function ChevronDownIcon({ size = 14 }: { readonly size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <polyline points="6 9 12 15 18 9" />
    </svg>
  );
}

function SwitchIcon({ size = 14 }: { readonly size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <polyline points="17 1 21 5 17 9" />
      <path d="M3 11V9a4 4 0 0 1 4-4h14" />
      <polyline points="7 23 3 19 7 15" />
      <path d="M21 13v2a4 4 0 0 1-4 4H3" />
    </svg>
  );
}

export default function ClientSelector() {
  const { selectedClient, setSelectedClient, setClients, clients } = useClientStore();
  const { data } = useTrAccounts();
  const queryClient = useQueryClient();
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (data?.data) {
      // Deduplicate by userId — one entry per client
      const seen = new Set<string>();
      const mapped: TrClient[] = [];
      for (const acc of data.data) {
        if (acc.userId && !seen.has(acc.userId)) {
          seen.add(acc.userId);
          mapped.push({
            userId: acc.userId,
            accountId: acc.id,
            accountName: acc.name,
            clientName: acc.clientName ?? acc.name,
            username: acc.username ?? acc.clientName ?? acc.name,
          });
        }
      }
      setClients(mapped);
    }
  }, [data, setClients]);

  const handleSelect = useCallback(
    (client: TrClient) => {
      setSelectedClient(client);
      setIsOpen(false);
      setSearch('');
      // Invalidate all queries to refetch with new userId
      queryClient.invalidateQueries();
    },
    [setSelectedClient, queryClient],
  );

  const handleClickOutside = useCallback((e: MouseEvent) => {
    if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
      setIsOpen(false);
      setSearch('');
    }
  }, []);

  useEffect(() => {
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [isOpen, handleClickOutside]);

  const filtered = search
    ? clients.filter(
        (c) =>
          c.username.toLowerCase().includes(search.toLowerCase()) ||
          c.clientName.toLowerCase().includes(search.toLowerCase()) ||
          c.accountId.toLowerCase().includes(search.toLowerCase()),
      )
    : clients;

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-border bg-surface hover:bg-default/40 transition-colors cursor-pointer text-sm"
      >
        {selectedClient ? (
          <>
            <SwitchIcon size={14} />
            <span className="font-medium text-foreground max-w-[140px] truncate">
              {selectedClient.username}
            </span>
          </>
        ) : (
          <>
            <SwitchIcon size={14} />
            <span className="text-foreground/50">Select client</span>
          </>
        )}
        <ChevronDownIcon size={12} />
      </button>

      {isOpen && (
        <div className="absolute right-0 top-full mt-2 w-72 bg-surface border border-border rounded-xl shadow-lg z-50 overflow-hidden">
          <div className="p-2">
            <input
              type="text"
              placeholder="Search clients..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-lg border border-border bg-surface-secondary text-foreground placeholder:text-foreground/40 focus:outline-none focus:ring-2 focus:ring-primary/30"
              autoFocus
            />
          </div>
          <div className="max-h-60 overflow-y-auto">
            {filtered.length === 0 ? (
              <p className="px-4 py-3 text-sm text-foreground/40 text-center">No clients found</p>
            ) : (
              filtered.map((client) => (
                <button
                  key={client.accountId}
                  type="button"
                  onClick={() => handleSelect(client)}
                  className={`w-full px-4 py-2.5 text-left hover:bg-default/40 transition-colors cursor-pointer border-0 bg-transparent ${
                    selectedClient?.userId === client.userId ? 'bg-primary/10' : ''
                  }`}
                >
                  <div className="text-sm font-medium text-foreground">{client.username}</div>
                  <div className="text-xs text-foreground/50">{client.clientName}</div>
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}
