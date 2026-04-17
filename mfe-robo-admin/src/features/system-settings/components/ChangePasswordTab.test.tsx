import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { ChangePasswordTab } from './ChangePasswordTab';

vi.mock('../hooks/useSettings', () => ({
  useChangePassword: () => ({ mutate: vi.fn(), isPending: false }),
}));

describe('ChangePasswordTab', () => {
  it('renders form', () => {
    render(<ChangePasswordTab />);
    expect(screen.getByText('Password requirements:')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Change Password' })).toBeInTheDocument();
  });
});
