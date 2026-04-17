import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import SystemSettingsPage from './SystemSettingsPage';

vi.mock('react-router', () => ({
  Link: ({ children }: { children: React.ReactNode }) => <span>{children}</span>,
}));

vi.mock('../components/AuditLogTab', () => ({
  AuditLogTab: () => <div>Audit Log Content</div>,
}));
vi.mock('../components/ChangePasswordTab', () => ({
  ChangePasswordTab: () => <div>Change Password Content</div>,
}));
vi.mock('../components/ParametersTab', () => ({
  ParametersTab: () => <div>Parameters Content</div>,
}));

describe('SystemSettingsPage', () => {
  it('renders page title', () => {
    render(<SystemSettingsPage />);
    expect(screen.getByText('System Settings')).toBeInTheDocument();
  });

  it('renders tab labels', () => {
    render(<SystemSettingsPage />);
    expect(screen.getByText('Parameters')).toBeInTheDocument();
    expect(screen.getByText('Audit Log')).toBeInTheDocument();
    expect(screen.getByText('Change Password')).toBeInTheDocument();
  });
});
