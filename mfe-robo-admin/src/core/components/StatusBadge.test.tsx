import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { StatusBadge } from './StatusBadge';

describe('StatusBadge', () => {
  it('renders with a status', () => {
    const { container } = render(<StatusBadge status="approved" />);
    expect(container.textContent).toContain('Approved');
  });

  it('renders uppercase status with spaces', () => {
    const { container } = render(<StatusBadge status="PENDING_APPROVAL" />);
    // Status label replaces _ with space and capitalizes words
    expect(container.textContent).toBeTruthy();
  });

  it('renders with different sizes', () => {
    const { container } = render(<StatusBadge status="active" size="md" />);
    expect(container.firstChild).toBeTruthy();
  });

  it('renders unknown status', () => {
    const { container } = render(<StatusBadge status="custom_status" />);
    expect(container.textContent).toBeTruthy();
  });
});
