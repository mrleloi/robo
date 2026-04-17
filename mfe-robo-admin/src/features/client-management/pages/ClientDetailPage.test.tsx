import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import ClientDetailPage from './ClientDetailPage';

vi.mock('react-router', () => ({
  Link: ({ children }: { children: React.ReactNode }) => <span>{children}</span>,
  useParams: () => ({ clientId: '1' }),
}));

vi.mock('../hooks/useClients', () => ({
  useClient: () => ({
    data: {
      id: '1',
      name: 'John Client',
      email: 'john@client.com',
      status: 'active',
    },
    isLoading: false,
  }),
}));

vi.mock('../components/AccountsTab', () => ({
  AccountsTab: () => <div>Accounts</div>,
}));
vi.mock('../components/PortfolioTab', () => ({
  PortfolioTab: () => <div>Portfolio</div>,
}));
vi.mock('../components/ProfileTab', () => ({
  ProfileTab: () => <div>Profile</div>,
}));
vi.mock('../components/RequestHistoryTab', () => ({
  RequestHistoryTab: () => <div>Request History</div>,
}));
vi.mock('../components/RiskProfileTab', () => ({
  RiskProfileTab: () => <div>Risk Profile</div>,
}));

describe('ClientDetailPage', () => {
  it('renders client detail', () => {
    render(<ClientDetailPage />);
    expect(screen.getAllByText('John Client').length).toBeGreaterThan(0);
  });
});
