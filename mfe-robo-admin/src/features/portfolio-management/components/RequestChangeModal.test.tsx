import { render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import type { UserPortfolio } from '../types/user-portfolio.types';
import { RequestChangeModal } from './RequestChangeModal';

vi.mock('../hooks/useUserPortfolios', () => ({
  useCreatePortfolioChangeRequest: () => ({ mutate: vi.fn(), isPending: false }),
}));

describe('RequestChangeModal', () => {
  it('renders nothing when closed', () => {
    const portfolio = { id: '1', riskLevel: 'medium', userId: 'u1' };
    const { container } = render(
      <RequestChangeModal
        isOpen={false}
        onClose={vi.fn()}
        portfolio={portfolio as unknown as UserPortfolio}
      />,
    );
    expect(container.firstChild).toBeNull();
  });
});
