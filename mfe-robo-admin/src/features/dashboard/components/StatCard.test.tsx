import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { StatCard } from './StatCard';

describe('StatCard', () => {
  it('renders title and value', () => {
    render(<StatCard title="Total Users" value={42} icon={<span>icon</span>} />);
    expect(screen.getByText('Total Users')).toBeInTheDocument();
    expect(screen.getByText('42')).toBeInTheDocument();
  });

  it('renders loading state', () => {
    const { container } = render(
      <StatCard title="Loading" value={0} icon={<span>icon</span>} isLoading />,
    );
    expect(container.querySelector('[class*="skeleton" i]')).toBeInTheDocument();
  });

  it('renders description when provided', () => {
    render(<StatCard title="Title" value={10} icon={<span>icon</span>} description="Some info" />);
    expect(screen.getByText('Some info')).toBeInTheDocument();
  });

  it('renders with different color variants', () => {
    const { container } = render(
      <StatCard title="Title" value={5} icon={<span>icon</span>} color="danger" />,
    );
    expect(container.firstChild).toBeInTheDocument();
  });
});
