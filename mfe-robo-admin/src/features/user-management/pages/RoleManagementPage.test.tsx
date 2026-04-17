import { type ReactNode } from 'react';

import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import type { Role, RolePermission } from '../types/user.types';
import RoleManagementPage from './RoleManagementPage';

// ─── Mock data ───────────────────────────────────────────────────────────────

const perm = (action: string): RolePermission => ({
  id: `perm-${action}`,
  permissionCode: `users:${action}`,
  resource: 'users',
  action,
  scope: 'global',
});

const mockPermissions: RolePermission[] = [perm('read'), perm('create')];

function buildRole(overrides: Partial<Role> & Pick<Role, 'id' | 'name' | 'displayName'>): Role {
  return { description: null, isSystem: false, userType: 'admin', permissions: [], ...overrides };
}

const mockRoles: Role[] = [
  buildRole({
    id: 'role-1',
    name: 'super_admin',
    displayName: 'Super Admin',
    description: 'Full system access',
    isSystem: true,
    userType: 'admin',
    permissions: mockPermissions,
  }),
  buildRole({ id: 'role-2', name: 'agent_basic', displayName: 'Basic Agent', userType: 'agent' }),
  buildRole({
    id: 'role-3',
    name: 'client_viewer',
    displayName: 'Client Viewer',
    description: 'Read-only client',
    userType: 'client',
    permissions: undefined,
  }),
];

const mockRoleDetail: Role = { ...mockRoles[0], permissions: mockPermissions };

// ─── Mocks ───────────────────────────────────────────────────────────────────

const useRolesMock = vi.fn<() => { data: Role[]; isLoading: boolean }>(() => ({
  data: [],
  isLoading: false,
}));

const useRoleMock = vi.fn<(id: string) => { data: Role | null; isLoading: boolean }>(() => ({
  data: null,
  isLoading: false,
}));

vi.mock('react-router', () => ({
  Link: ({ children }: { children: React.ReactNode }) => <span>{children}</span>,
}));

vi.mock('../../../core/auth/components/PermissionGate', () => ({
  PermissionGate: ({ children, permission }: { children: React.ReactNode; permission: string }) => (
    <div data-testid={`permission-gate-${permission}`}>{children}</div>
  ),
}));

vi.mock('../hooks/useUsers', () => ({
  useRoles: (...args: unknown[]) => useRolesMock(...(args as [])),
  useRole: (...args: unknown[]) => useRoleMock(...(args as [string])),
}));

vi.mock('../components/PermissionMatrix', () => ({
  PermissionMatrix: ({ permissions }: { permissions: RolePermission[] }) => (
    <div data-testid="permission-matrix">Permissions: {permissions.length}</div>
  ),
}));

// Mock HeroUI Modal to avoid react-aria concurrent rendering issues in tests
vi.mock('@heroui/react', async (importOriginal) => {
  const actual = await importOriginal<Record<string, unknown>>();
  const slot = (testId?: string) => {
    const Slot = ({ children }: { children: ReactNode }) => (
      <div data-testid={testId}>{children}</div>
    );
    return Slot;
  };
  const MockModal = Object.assign(slot('modal'), {
    Backdrop: slot(),
    Container: slot(),
    Dialog: slot(),
    Header: slot('modal-header'),
    Body: slot('modal-body'),
    CloseTrigger: () => <button type="button">Close</button>,
  });

  return {
    ...actual,
    Modal: MockModal,
    useOverlayState: ({ isOpen }: { isOpen: boolean; onOpenChange: (open: boolean) => void }) => ({
      isOpen,
    }),
  };
});

// Mock DataTable to avoid react-aria Table concurrent rendering errors
vi.mock('../../../core/components/DataTable', () => ({
  DataTable: <T extends Record<string, unknown>>({
    columns,
    data,
    isLoading,
    emptyState,
    onRowClick,
  }: {
    columns: Array<{
      key: string;
      label: string;
      render?: (value: unknown, row: T) => ReactNode;
    }>;
    data: T[];
    isLoading?: boolean;
    emptyState?: ReactNode;
    onRowClick?: (row: T) => void;
  }) => {
    if (isLoading) return <div data-testid="loading-state">Loading...</div>;
    if (data.length === 0) return <>{emptyState}</>;
    return (
      <table data-testid="data-table">
        <thead>
          <tr>
            {columns.map((col) => (
              <th key={col.key}>{col.label}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {data.map((row, idx) => (
            <tr
              key={String(row.id ?? idx)}
              onClick={() => onRowClick?.(row)}
              data-testid={`row-${String(row.id ?? idx)}`}
            >
              {columns.map((col) => (
                <td key={col.key}>
                  {col.render ? col.render(row[col.key], row) : String(row[col.key] ?? '')}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    );
  },
}));

// ─── Helpers ────────────────────────────────────────────────────────────────

async function openRoleModal(roleName: string, roleData?: Role | null, isLoading = false) {
  useRoleMock.mockReturnValue({ data: roleData ?? null, isLoading });
  const user = userEvent.setup();
  render(<RoleManagementPage />);
  await user.click(screen.getByText(roleName));
}

// ─── Tests ───────────────────────────────────────────────────────────────────

describe('RoleManagementPage', () => {
  it('renders page title and description', () => {
    render(<RoleManagementPage />);
    expect(screen.getByText('Roles')).toBeInTheDocument();
    expect(screen.getByText('Manage roles and permissions')).toBeInTheDocument();
  });

  it('renders Add Role button inside PermissionGate with roles:create', () => {
    render(<RoleManagementPage />);
    const gate = screen.getByTestId('permission-gate-roles:create');
    expect(within(gate).getByText('Add Role')).toBeInTheDocument();
  });

  it('renders empty state when no roles', () => {
    render(<RoleManagementPage />);
    expect(screen.getByText('No roles found')).toBeInTheDocument();
    expect(screen.getByText('No roles have been configured.')).toBeInTheDocument();
  });

  it('renders loading state', () => {
    useRolesMock.mockReturnValue({ data: [], isLoading: true });
    render(<RoleManagementPage />);
    // DataTable shows LoadingState when isLoading=true
    expect(screen.queryByText('No roles found')).not.toBeInTheDocument();
    useRolesMock.mockReturnValue({ data: [], isLoading: false });
  });

  describe('with role data', () => {
    beforeEach(() => {
      useRolesMock.mockReturnValue({ data: mockRoles, isLoading: false });
    });

    afterEach(() => {
      useRolesMock.mockReturnValue({ data: [], isLoading: false });
    });

    it('renders role display names, internal names, and user type chips', () => {
      render(<RoleManagementPage />);
      for (const role of mockRoles) {
        expect(screen.getByText(role.displayName)).toBeInTheDocument();
        expect(screen.getByText(role.name)).toBeInTheDocument();
        expect(screen.getByText(role.userType)).toBeInTheDocument();
      }
    });

    it('renders system badge for system roles and Custom for non-system', () => {
      render(<RoleManagementPage />);
      // "System" appears as both column header and chip — use getAllByText
      const systemTexts = screen.getAllByText('System');
      expect(systemTexts.length).toBeGreaterThanOrEqual(2); // header + chip
      const customLabels = screen.getAllByText('Custom');
      expect(customLabels).toHaveLength(2);
    });

    it('renders descriptions', () => {
      render(<RoleManagementPage />);
      expect(screen.getByText('Full system access')).toBeInTheDocument();
      expect(screen.getByText('Read-only client')).toBeInTheDocument();
    });

    it('renders permission counts', () => {
      render(<RoleManagementPage />);
      expect(screen.getByText('2 permissions')).toBeInTheDocument();
      // role-2 has empty array, role-3 has undefined — both show 0
      const zeroCounts = screen.getAllByText('0 permissions');
      expect(zeroCounts).toHaveLength(2);
    });

    it('renders column headers', () => {
      render(<RoleManagementPage />);
      expect(screen.getByText('Name')).toBeInTheDocument();
      expect(screen.getByText('User Type')).toBeInTheDocument();
      expect(screen.getByText('Description')).toBeInTheDocument();
      expect(screen.getByText('Permissions')).toBeInTheDocument();
    });

    it('does not show empty state when roles exist', () => {
      render(<RoleManagementPage />);
      expect(screen.queryByText('No roles found')).not.toBeInTheDocument();
    });
  });

  describe('role detail modal', () => {
    beforeEach(() => {
      useRolesMock.mockReturnValue({ data: mockRoles, isLoading: false });
    });

    afterEach(() => {
      useRolesMock.mockReturnValue({ data: [], isLoading: false });
      useRoleMock.mockReturnValue({ data: null, isLoading: false });
    });

    it('opens modal and shows role detail with permissions when row is clicked', async () => {
      await openRoleModal('Super Admin', mockRoleDetail);
      expect(useRoleMock).toHaveBeenCalledWith('role-1');
      expect(screen.getByTestId('modal')).toBeInTheDocument();
      expect(screen.getByTestId('permission-matrix')).toBeInTheDocument();
    });

    it('shows loading state in modal while fetching role detail', async () => {
      await openRoleModal('Super Admin', null, true);
      expect(screen.getByText('Loading...')).toBeInTheDocument();
    });

    it('shows fallback header when role data is not yet loaded', async () => {
      await openRoleModal('Basic Agent', null, true);
      expect(screen.getByText('Role Detail')).toBeInTheDocument();
    });

    it('shows role display name and description in modal header', async () => {
      await openRoleModal('Super Admin', mockRoleDetail);
      const header = screen.getByTestId('modal-header');
      expect(within(header).getByText('Super Admin')).toBeInTheDocument();
      expect(within(header).getByText('Full system access')).toBeInTheDocument();
    });

    it('shows no permissions message when role has no permissions data', async () => {
      await openRoleModal('Client Viewer', { ...mockRoles[2], permissions: undefined });
      expect(screen.getByText('No permissions data available.')).toBeInTheDocument();
    });

    it('renders PermissionMatrix when role has permissions', async () => {
      await openRoleModal('Super Admin', mockRoleDetail);
      expect(screen.getByTestId('permission-matrix')).toHaveTextContent('Permissions: 2');
    });
  });
});
