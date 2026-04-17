import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import OrganizationPage from './OrganizationPage';

vi.mock('react-router', () => ({
  Link: ({ children }: { children: React.ReactNode }) => <span>{children}</span>,
}));

vi.mock('../../../core/auth/components/PermissionGate', () => ({
  PermissionGate: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

vi.mock('../hooks/useOrganization', () => ({
  useCompanies: () => ({ data: { data: [] }, isLoading: false }),
  useBranches: () => ({ data: { data: [] }, isLoading: false }),
  useAgents: () => ({ data: { data: [] }, isLoading: false }),
  useTrCodes: () => ({ data: { data: [] }, isLoading: false }),
  useCreateCompany: () => ({ mutate: vi.fn(), isPending: false }),
  useCreateBranch: () => ({ mutate: vi.fn(), isPending: false }),
  useCreateAgent: () => ({ mutate: vi.fn(), isPending: false }),
  useCreateTrCode: () => ({ mutate: vi.fn(), isPending: false }),
}));

vi.mock('../components/CompanyFormModal', () => ({
  CompanyFormModal: () => null,
}));

vi.mock('../components/BranchFormModal', () => ({
  BranchFormModal: () => null,
}));

vi.mock('../components/AgentFormModal', () => ({
  AgentFormModal: () => null,
}));

vi.mock('../components/TrCodeFormModal', () => ({
  TrCodeFormModal: () => null,
}));

describe('OrganizationPage', () => {
  it('renders page title', () => {
    render(<OrganizationPage />);
    expect(screen.getByText('Organization')).toBeInTheDocument();
  });

  it('renders tab labels', () => {
    render(<OrganizationPage />);
    expect(screen.getByText('Companies')).toBeInTheDocument();
    expect(screen.getByText('Branches')).toBeInTheDocument();
    expect(screen.getByText('Agents')).toBeInTheDocument();
    expect(screen.getByText('TR Codes')).toBeInTheDocument();
  });

  it('renders add company button', () => {
    render(<OrganizationPage />);
    expect(screen.getByText('Add Company')).toBeInTheDocument();
  });

  it('renders empty state for companies', () => {
    render(<OrganizationPage />);
    expect(screen.getByText('No companies')).toBeInTheDocument();
  });
});
