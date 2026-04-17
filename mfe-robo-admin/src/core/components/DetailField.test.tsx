import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { DetailField } from './DetailField';

describe('DetailField', () => {
  it('renders label and children', () => {
    render(<DetailField label="Name">John Doe</DetailField>);
    expect(screen.getByText('Name')).toBeInTheDocument();
    expect(screen.getByText('John Doe')).toBeInTheDocument();
  });

  it('applies custom className', () => {
    const { container } = render(
      <DetailField label="Email" className="col-span-2">
        test@example.com
      </DetailField>,
    );
    expect(container.firstChild).toHaveClass('col-span-2');
  });

  it('applies custom valueClassName', () => {
    render(
      <DetailField label="Status" valueClassName="text-success">
        Active
      </DetailField>,
    );
    expect(screen.getByText('Active').closest('dd')).toHaveClass('text-success');
  });

  it('uses default valueClassName', () => {
    render(<DetailField label="Field">Value</DetailField>);
    expect(screen.getByText('Value').closest('dd')).toHaveClass('text-foreground');
  });
});
