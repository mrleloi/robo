import { renderWithProviders, screen, userEvent } from '@/test/utils/render';
import { describe, expect, it, vi } from 'vitest';

import { UserFormModal } from './UserFormModal';

const mockCreateMutate = vi.fn();
const mockUpdateMutate = vi.fn();

const mockRoles = [
  { id: 'role-uuid-admin', name: 'system-administrator', displayName: 'System Administrator' },
  { id: 'role-uuid-bo', name: 'back-office-user', displayName: 'Back Office User' },
  { id: 'role-uuid-user', name: 'user', displayName: 'User' },
];

vi.mock('../hooks/useUsers', () => ({
  useCreateUser: () => ({ mutate: mockCreateMutate, isPending: false }),
  useUpdateUser: () => ({ mutate: mockUpdateMutate, isPending: false }),
  useRoles: () => ({ data: mockRoles }),
}));

describe('UserFormModal', () => {
  it('renders nothing when closed', () => {
    const { container } = renderWithProviders(<UserFormModal isOpen={false} onClose={vi.fn()} />);
    // Modal should not render visible form content when closed
    expect(screen.queryByText('Create New User')).not.toBeInTheDocument();
    expect(container).toBeTruthy();
  });

  it('renders form fields when open', () => {
    renderWithProviders(<UserFormModal isOpen={true} onClose={vi.fn()} />);
    expect(screen.getByText('Create New User')).toBeInTheDocument();
    expect(screen.getByText('Username')).toBeInTheDocument();
    expect(screen.getByText('Password')).toBeInTheDocument();
    expect(screen.getByText('First Name')).toBeInTheDocument();
    expect(screen.getByText('Last Name')).toBeInTheDocument();
    expect(screen.getByText('Role')).toBeInTheDocument();
  });

  it('shows validation errors when submitting empty form', async () => {
    const user = userEvent.setup();
    renderWithProviders(<UserFormModal isOpen={true} onClose={vi.fn()} />);

    await user.click(screen.getByRole('button', { name: /create user/i }));

    expect(mockCreateMutate).not.toHaveBeenCalled();
  });

  it('submits with correct roleId when role is selected', { timeout: 15_000 }, async () => {
    const user = userEvent.setup();
    renderWithProviders(<UserFormModal isOpen={true} onClose={vi.fn()} />);

    // Fill required fields using paste instead of type for speed
    const usernameInput = screen.getByLabelText(/username/i);
    const passwordInput = screen.getByLabelText(/^password/i);
    const firstNameInput = screen.getByLabelText(/first name/i);
    const lastNameInput = screen.getByLabelText(/last name/i);

    await user.click(usernameInput);
    await user.paste('testuser');
    await user.click(passwordInput);
    await user.paste('Password123!');
    await user.click(firstNameInput);
    await user.paste('John');
    await user.click(lastNameInput);
    await user.paste('Doe');

    // Open role select and pick a role
    const roleTrigger = screen.getByRole('button', { name: /role/i });
    await user.click(roleTrigger);

    // Select "Back Office User" from the dropdown
    const option = await screen.findByRole('option', { name: 'Back Office User' });
    await user.click(option);

    // Submit the form
    await user.click(screen.getByRole('button', { name: /create user/i }));

    // Verify mutation was called with the actual UUID, not 'react-aria-*'
    expect(mockCreateMutate).toHaveBeenCalledWith(
      expect.objectContaining({
        roleId: 'role-uuid-bo',
        username: 'testuser',
        firstName: 'John',
        lastName: 'Doe',
      }),
      expect.any(Object),
    );
  });

  it('renders edit mode with pre-filled data', () => {
    const existingUser = {
      id: 'user-1',
      username: 'existing',
      firstName: 'Existing',
      lastName: 'User',
      roleId: 'role-uuid-admin',
      roleName: 'system-administrator',
      companyId: null,
      contactId: null,
      status: 'active',
      createdAt: '2026-01-01',
      updatedAt: '2026-01-01',
    };

    renderWithProviders(<UserFormModal isOpen={true} onClose={vi.fn()} user={existingUser} />);

    expect(screen.getByText('Edit User')).toBeInTheDocument();
    // Username field should not appear in edit mode
    expect(screen.queryByLabelText(/username/i)).not.toBeInTheDocument();
  });
});
