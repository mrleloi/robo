import { useEffect } from 'react';

import { useClientStore, type TrClient } from '@/store/useClientStore';
import { useQueryClient } from '@tanstack/react-query';

import { useTrAccounts } from '@/hooks/tr/useTrAccounts';

export default function ClientGate() {
  const { setSelectedClient, setClients, clients } = useClientStore();
  const { data, isLoading } = useTrAccounts();
  const queryClient = useQueryClient();

  useEffect(() => {
    if (data?.data) {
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

  const handleSelect = (client: TrClient) => {
    setSelectedClient(client);
    queryClient.invalidateQueries();
  };

  if (isLoading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <div className="text-foreground/50">Loading clients...</div>
      </div>
    );
  }

  return (
    <div className="flex-1 flex items-center justify-center">
      <div className="w-full max-w-lg px-6">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-primary/10 mb-4">
            <svg
              width="32"
              height="32"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="text-primary"
            >
              <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
              <circle cx="9" cy="7" r="4" />
              <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
              <path d="M16 3.13a4 4 0 0 1 0 7.75" />
            </svg>
          </div>
          <h2 className="text-xl font-semibold text-foreground mb-2">Select a Client</h2>
          <p className="text-sm text-foreground/50">
            Choose a client to view their portfolio and account information.
          </p>
        </div>

        <div className="space-y-2">
          {clients.map((client) => (
            <button
              key={client.userId}
              type="button"
              onClick={() => handleSelect(client)}
              className="w-full flex items-center gap-4 p-4 rounded-xl border border-border bg-surface hover:bg-default/40 hover:border-primary/30 transition-all cursor-pointer text-left"
            >
              <div className="flex items-center justify-center w-10 h-10 rounded-full bg-primary/10 shrink-0">
                <span className="text-sm font-semibold text-primary">
                  {client.username.charAt(0).toUpperCase()}
                </span>
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-sm font-medium text-foreground truncate">
                  {client.username}
                </div>
                <div className="text-xs text-foreground/50">{client.clientName}</div>
              </div>
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="text-foreground/30 shrink-0"
              >
                <polyline points="9 18 15 12 9 6" />
              </svg>
            </button>
          ))}

          {clients.length === 0 && (
            <p className="text-center text-sm text-foreground/40 py-8">
              No clients assigned to you.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
