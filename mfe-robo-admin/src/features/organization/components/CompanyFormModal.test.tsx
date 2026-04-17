import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { CompanyFormModal } from './CompanyFormModal';

describe('CompanyFormModal', () => {
  it('renders form when open', () => {
    render(<CompanyFormModal isOpen={true} onClose={vi.fn()} onSubmit={vi.fn()} />);
    expect(screen.getByText('Add Company')).toBeInTheDocument();
  });

  it('renders nothing when closed', () => {
    const { container } = render(
      <CompanyFormModal isOpen={false} onClose={vi.fn()} onSubmit={vi.fn()} />,
    );
    expect(container.querySelector('[role="dialog"]')).not.toBeInTheDocument();
  });
});
