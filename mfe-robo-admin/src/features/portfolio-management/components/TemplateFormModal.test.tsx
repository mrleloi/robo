import { render } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { TemplateFormModal } from './TemplateFormModal';

vi.mock('../hooks/usePortfolioTemplates', () => ({
  useCreatePortfolioTemplate: () => ({ mutate: vi.fn(), isPending: false }),
  useUpdatePortfolioTemplate: () => ({ mutate: vi.fn(), isPending: false }),
}));

vi.mock('../../instruments/hooks/useInstruments', () => ({
  useInstruments: () => ({ data: { data: [] }, isLoading: false }),
}));

describe('TemplateFormModal', () => {
  it('renders nothing when closed', () => {
    const { container } = render(<TemplateFormModal isOpen={false} onClose={vi.fn()} />);
    expect(container.firstChild).toBeNull();
  });
});
