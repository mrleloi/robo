import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { AdminUser, ManagedClient } from '../types/user.types';
import UserDetailPage from './UserDetailPage';

const mockNavigate = vi.fn();

vi.mock('react-router', () => ({
  useParams: () => ({ id: 'user-1' }),
  useNavigate: () => mockNavigate,
}));

vi.mock('../../../core/auth/components/PermissionGate', () => ({
  PermissionGate: ({ children }: { children: React.ReactNode }) => <>{children}</>,
}));

vi.mock('../../../core/components/heroui-compat', () => ({
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  CompatButton: (props: any) => (
    <button onClick={props.onPress} aria-label={props['aria-label']}>
      {props.children}
    </button>
  ),
}));

vi.mock('../../../core/components/LoadingState', () => ({
  LoadingState: () => <div data-testid="loading-state">Loading...</div>,
}));

vi.mock('../../../core/components/PageHeader', () => ({
  PageHeader: ({ title, actions }: { title: string; actions?: React.ReactNode }) => (
    <div>
      <h1>{title}</h1>
      {actions}
    </div>
  ),
}));

vi.mock('../components/UserFormModal', () => ({
  UserFormModal: ({ isOpen }: { isOpen: boolean }) =>
    isOpen ? <div data-testid="user-form-modal">UserFormModal</div> : null,
}));

vi.mock('@heroui/react', () => ({
  Card: ({ children, className }: { children: React.ReactNode; className?: string }) => (
    <div className={className}>{children}</div>
  ),
  CardHeader: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  CardContent: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  Chip: ({ children }: { children: React.ReactNode }) => <span>{children}</span>,
  Modal: Object.assign(
    ({ children, state }: { children: React.ReactNode; state: { isOpen: boolean } }) =>
      state.isOpen ? <div data-testid="modal">{children}</div> : null,
    {
      Backdrop: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
      Container: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
      Dialog: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
      CloseTrigger: () => null,
      Header: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
      Heading: ({ children }: { children: React.ReactNode }) => <h2>{children}</h2>,
      Body: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
      Footer: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
    },
  ),
  Table: Object.assign(({ children }: { children: React.ReactNode }) => <table>{children}</table>, {
    ScrollContainer: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
    Content: ({ children }: { children: React.ReactNode }) => <>{children}</>,
    Header: ({ children }: { children: React.ReactNode }) => (
      <thead>
        <tr>{children}</tr>
      </thead>
    ),
    Column: ({ children }: { children: React.ReactNode }) => <th>{children}</th>,
    Body: ({ children }: { children: React.ReactNode }) => <tbody>{children}</tbody>,
    Row: ({ children }: { children: React.ReactNode }) => <tr>{children}</tr>,
    Cell: ({ children }: { children: React.ReactNode }) => <td>{children}</td>,
  }),
  useOverlayState: ({ isOpen }: { isOpen: boolean }) => ({ isOpen }),
}));

const mockUseUser = vi.fn();
const mockUseRoleMap = vi.fn();
const mockUseDeleteUser = vi.fn();
const mockUseManagedClients = vi.fn();
const mockUseRemoveManagedClient = vi.fn();
const mockUseAssignableClients = vi.fn();
const mockUseAssignManagedClient = vi.fn();

vi.mock('../hooks/useUsers', () => ({
  useUser: (...args: unknown[]) => mockUseUser(...args),
  useRoleMap: () => mockUseRoleMap(),
  useDeleteUser: () => mockUseDeleteUser(),
  useManagedClients: (...args: unknown[]) => mockUseManagedClients(...args),
  useRemoveManagedClient: () => mockUseRemoveManagedClient(),
  useAssignableClients: (...args: unknown[]) => mockUseAssignableClients(...args),
  useAssignManagedClient: () => mockUseAssignManagedClient(),
}));

function buildUser(overrides: Partial<AdminUser> = {}): AdminUser {
  return {
    id: 'user-1',
    username: 'jdoe',
    firstName: 'John',
    lastName: 'Doe',
    roleId: 'role-1',
    companyId: 'COM-001',
    contactId: 'CON-001',
    status: 'active',
    lastLogin: '2025-01-15T10:00:00Z',
    createdAt: '2025-01-01T00:00:00Z',
    updatedAt: '2025-01-10T00:00:00Z',
    ...overrides,
  };
}

function buildClient(overrides: Partial<ManagedClient> = {}): ManagedClient {
  return {
    clientId: 'client-1',
    clientName: 'Jane Client',
    userId: 'user-2',
    username: 'jclient',
    firstName: 'Jane',
    lastName: 'Client',
    status: 'active',
    ...overrides,
  };
}

function setupDefaults(user?: AdminUser | null, roleMap?: Record<string, string>) {
  mockUseUser.mockReturnValue({
    data: user === undefined ? buildUser() : user,
    isLoading: false,
  });
  mockUseRoleMap.mockReturnValue(roleMap ?? { 'role-1': 'Admin' });
  mockUseDeleteUser.mockReturnValue({ mutate: vi.fn(), isPending: false });
  mockUseManagedClients.mockReturnValue({ data: [], isLoading: false });
  mockUseRemoveManagedClient.mockReturnValue({ mutate: vi.fn(), isPending: false });
  mockUseAssignableClients.mockReturnValue({ data: [], isLoading: false });
  mockUseAssignManagedClient.mockReturnValue({ mutate: vi.fn(), isPending: false });
}

describe('UserDetailPage', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    setupDefaults();
  });

  it('renders loading state', () => {
    mockUseUser.mockReturnValue({ data: undefined, isLoading: true });
    mockUseRoleMap.mockReturnValue({});
    mockUseDeleteUser.mockReturnValue({ mutate: vi.fn(), isPending: false });
    mockUseManagedClients.mockReturnValue({ data: undefined, isLoading: false });
    mockUseRemoveManagedClient.mockReturnValue({ mutate: vi.fn(), isPending: false });
    mockUseAssignableClients.mockReturnValue({ data: [], isLoading: false });
    mockUseAssignManagedClient.mockReturnValue({ mutate: vi.fn(), isPending: false });
    render(<UserDetailPage />);
    expect(screen.getByText('User Detail')).toBeInTheDocument();
    expect(screen.getByTestId('loading-state')).toBeInTheDocument();
  });

  it('renders not found state', () => {
    setupDefaults(null);
    render(<UserDetailPage />);
    expect(screen.getByText('User Not Found')).toBeInTheDocument();
    expect(screen.getByText('The user could not be found.')).toBeInTheDocument();
  });

  it('renders user information card', () => {
    render(<UserDetailPage />);
    expect(screen.getByText('User Information')).toBeInTheDocument();
    expect(screen.getByText('jdoe')).toBeInTheDocument();
    // "John Doe" appears in both page header title and info card
    expect(screen.getAllByText('John Doe').length).toBeGreaterThanOrEqual(1);
    expect(screen.getByText('Admin')).toBeInTheDocument();
    expect(screen.getByText('active')).toBeInTheDocument();
    expect(screen.getByText('COM-001')).toBeInTheDocument();
    expect(screen.getByText('CON-001')).toBeInTheDocument();
  });

  it('uses username as fullName when first/last name missing', () => {
    setupDefaults(buildUser({ firstName: null, lastName: null }));
    render(<UserDetailPage />);
    // fullName should fall back to username
    const usernameElements = screen.getAllByText('jdoe');
    expect(usernameElements.length).toBeGreaterThanOrEqual(1);
  });

  it('renders "Never" when lastLogin is absent', () => {
    setupDefaults(buildUser({ lastLogin: undefined }));
    render(<UserDetailPage />);
    expect(screen.getByText('Never')).toBeInTheDocument();
  });

  it('renders "-" for null companyId and contactId', () => {
    setupDefaults(buildUser({ companyId: null, contactId: null }));
    render(<UserDetailPage />);
    const dashes = screen.getAllByText('-');
    expect(dashes.length).toBeGreaterThanOrEqual(2);
  });

  it('renders inactive status', () => {
    setupDefaults(buildUser({ status: 'inactive' }));
    render(<UserDetailPage />);
    expect(screen.getByText('inactive')).toBeInTheDocument();
  });

  it('defaults status to "active" when undefined', () => {
    setupDefaults(buildUser({ status: undefined }));
    render(<UserDetailPage />);
    expect(screen.getByText('active')).toBeInTheDocument();
  });

  it('displays roleId when roleMap has no entry', () => {
    setupDefaults(buildUser({ roleId: 'unknown-role' }), {});
    render(<UserDetailPage />);
    expect(screen.getByText('unknown-role')).toBeInTheDocument();
  });

  it('renders Back, Edit, Delete buttons', () => {
    render(<UserDetailPage />);
    expect(screen.getByText('Back')).toBeInTheDocument();
    expect(screen.getByText('Edit')).toBeInTheDocument();
    expect(screen.getByText('Delete')).toBeInTheDocument();
  });

  it('navigates back on Back click', async () => {
    const user = userEvent.setup();
    render(<UserDetailPage />);
    await user.click(screen.getByText('Back'));
    expect(mockNavigate).toHaveBeenCalledWith('/user-management');
  });

  it('opens edit modal on Edit click', async () => {
    const user = userEvent.setup();
    render(<UserDetailPage />);
    await user.click(screen.getByText('Edit'));
    expect(screen.getByTestId('user-form-modal')).toBeInTheDocument();
  });

  it('confirms and deletes user', async () => {
    const mockMutate = vi.fn();
    mockUseDeleteUser.mockReturnValue({ mutate: mockMutate, isPending: false });
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    const user = userEvent.setup();
    render(<UserDetailPage />);
    await user.click(screen.getByText('Delete'));
    expect(mockMutate).toHaveBeenCalledWith(
      'user-1',
      expect.objectContaining({ onSuccess: expect.any(Function) }),
    );
  });

  it('does not delete when confirm cancelled', async () => {
    const mockMutate = vi.fn();
    mockUseDeleteUser.mockReturnValue({ mutate: mockMutate, isPending: false });
    vi.spyOn(window, 'confirm').mockReturnValue(false);
    const user = userEvent.setup();
    render(<UserDetailPage />);
    await user.click(screen.getByText('Delete'));
    expect(mockMutate).not.toHaveBeenCalled();
  });

  describe('Trading Representative features', () => {
    beforeEach(() => {
      setupDefaults(buildUser({ roleId: 'role-tr' }), { 'role-tr': 'Trading Representative' });
    });

    it('renders managed clients section', () => {
      render(<UserDetailPage />);
      expect(screen.getByText('Managed Clients')).toBeInTheDocument();
      expect(screen.getByText('Add Client')).toBeInTheDocument();
    });

    it('renders empty managed clients message', () => {
      render(<UserDetailPage />);
      expect(
        screen.getByText('This trading representative has no managed clients.'),
      ).toBeInTheDocument();
    });

    it('renders loading state for managed clients', () => {
      mockUseManagedClients.mockReturnValue({ data: undefined, isLoading: true });
      render(<UserDetailPage />);
      expect(screen.getAllByTestId('loading-state').length).toBeGreaterThanOrEqual(1);
    });

    it('renders managed clients table', () => {
      const clients = [
        buildClient(),
        buildClient({
          clientId: 'client-2',
          firstName: null,
          lastName: null,
          clientName: 'Corp Client',
          status: 'inactive',
        }),
      ];
      mockUseManagedClients.mockReturnValue({ data: clients, isLoading: false });
      render(<UserDetailPage />);
      // Client names appear in table cells
      expect(screen.getAllByText('Jane Client').length).toBeGreaterThanOrEqual(1);
      expect(screen.getAllByText('jclient').length).toBeGreaterThanOrEqual(1);
      expect(screen.getByText('Corp Client')).toBeInTheDocument();
    });

    it('renders client count badge', () => {
      mockUseManagedClients.mockReturnValue({ data: [buildClient()], isLoading: false });
      render(<UserDetailPage />);
      expect(screen.getByText('(1)')).toBeInTheDocument();
    });

    it('renders dash for client without name or username', () => {
      const client = buildClient({
        firstName: null,
        lastName: null,
        clientName: null,
        username: null,
      });
      mockUseManagedClients.mockReturnValue({ data: [client], isLoading: false });
      render(<UserDetailPage />);
      const dashes = screen.getAllByText('-');
      expect(dashes.length).toBeGreaterThanOrEqual(1);
    });

    it('opens assign modal on Add Client click', async () => {
      const user = userEvent.setup();
      render(<UserDetailPage />);
      await user.click(screen.getByText('Add Client'));
      expect(screen.getByText('Add Managed Client')).toBeInTheDocument();
    });

    it('renders empty assignable clients message', async () => {
      const user = userEvent.setup();
      render(<UserDetailPage />);
      await user.click(screen.getByText('Add Client'));
      expect(screen.getByText('No assignable clients available.')).toBeInTheDocument();
    });

    it('renders assignable clients loading state', async () => {
      mockUseAssignableClients.mockReturnValue({ data: undefined, isLoading: true });
      const user = userEvent.setup();
      render(<UserDetailPage />);
      await user.click(screen.getByText('Add Client'));
      expect(screen.getAllByTestId('loading-state').length).toBeGreaterThanOrEqual(1);
    });

    it('renders assignable clients table', async () => {
      const clients = [
        buildClient({
          userId: 'ac1',
          username: 'aclient1',
          firstName: 'Alice',
          lastName: 'Smith',
        }),
      ];
      mockUseAssignableClients.mockReturnValue({ data: clients, isLoading: false });
      const user = userEvent.setup();
      render(<UserDetailPage />);
      await user.click(screen.getByText('Add Client'));
      expect(screen.getByText('Alice Smith')).toBeInTheDocument();
      expect(screen.getByText('aclient1')).toBeInTheDocument();
    });

    it('renders assignable client with missing name as dash', async () => {
      const clients = [
        buildClient({
          userId: 'ac1',
          username: 'aclient1',
          firstName: null,
          lastName: null,
        }),
      ];
      mockUseAssignableClients.mockReturnValue({ data: clients, isLoading: false });
      const user = userEvent.setup();
      render(<UserDetailPage />);
      await user.click(screen.getByText('Add Client'));
      const dashes = screen.getAllByText('-');
      expect(dashes.length).toBeGreaterThanOrEqual(1);
    });

    it('opens confirm remove modal', async () => {
      mockUseManagedClients.mockReturnValue({ data: [buildClient()], isLoading: false });
      const user = userEvent.setup();
      render(<UserDetailPage />);
      await user.click(screen.getByLabelText('Remove client'));
      expect(screen.getByText('Remove Managed Client')).toBeInTheDocument();
      expect(screen.getAllByText(/Jane Client/).length).toBeGreaterThanOrEqual(1);
    });

    it('confirms client removal', async () => {
      const mockRemoveMutate = vi.fn();
      mockUseRemoveManagedClient.mockReturnValue({ mutate: mockRemoveMutate, isPending: false });
      mockUseManagedClients.mockReturnValue({ data: [buildClient()], isLoading: false });
      const user = userEvent.setup();
      render(<UserDetailPage />);
      await user.click(screen.getByLabelText('Remove client'));
      await user.click(screen.getByText('Remove'));
      expect(mockRemoveMutate).toHaveBeenCalledWith(
        { userId: 'user-1', clientId: 'client-1' },
        expect.objectContaining({ onSuccess: expect.any(Function) }),
      );
    });

    it('cancels client removal', async () => {
      const mockRemoveMutate = vi.fn();
      mockUseRemoveManagedClient.mockReturnValue({ mutate: mockRemoveMutate, isPending: false });
      mockUseManagedClients.mockReturnValue({ data: [buildClient()], isLoading: false });
      const user = userEvent.setup();
      render(<UserDetailPage />);
      await user.click(screen.getByLabelText('Remove client'));
      await user.click(screen.getByText('Cancel'));
      expect(mockRemoveMutate).not.toHaveBeenCalled();
    });

    it('renders confirm modal display name fallback chain', async () => {
      const client = buildClient({ clientName: null, username: 'fallback-user' });
      mockUseManagedClients.mockReturnValue({ data: [client], isLoading: false });
      const user = userEvent.setup();
      render(<UserDetailPage />);
      await user.click(screen.getByLabelText('Remove client'));
      expect(screen.getAllByText(/fallback-user/).length).toBeGreaterThanOrEqual(1);
    });
  });

  describe('non-TR role', () => {
    it('does not render managed clients section', () => {
      render(<UserDetailPage />);
      expect(screen.queryByText('Managed Clients')).not.toBeInTheDocument();
    });
  });
});
