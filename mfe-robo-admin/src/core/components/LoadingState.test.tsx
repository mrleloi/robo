import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { LoadingState } from './LoadingState';

describe('LoadingState', () => {
  it('renders table type by default', () => {
    const { container } = render(<LoadingState />);
    expect(container.querySelector('.animate-pulse')).toBeInTheDocument();
  });

  it('renders table type with custom rows', () => {
    const { container } = render(<LoadingState type="table" rows={3} />);
    const pulses = container.querySelectorAll('.animate-pulse');
    expect(pulses.length).toBe(4); // 1 header + 3 rows
  });

  it('renders card type', () => {
    const { container } = render(<LoadingState type="card" count={2} />);
    const pulses = container.querySelectorAll('.animate-pulse');
    expect(pulses.length).toBe(2);
  });

  it('renders detail type', () => {
    const { container } = render(<LoadingState type="detail" />);
    const pulses = container.querySelectorAll('.animate-pulse');
    expect(pulses.length).toBe(3);
  });
});
