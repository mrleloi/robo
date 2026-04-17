import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import type { RolePermission } from '../types/user.types';
import { PermissionMatrix } from './PermissionMatrix';

describe('PermissionMatrix', () => {
  it('renders no permissions message when empty', () => {
    render(<PermissionMatrix permissions={[]} />);
    expect(screen.getByText('No permissions assigned.')).toBeInTheDocument();
  });

  it('renders permission table', () => {
    const permissions = [
      { id: '1', resource: 'users', action: 'read', scope: 'global', permissionCode: 'users:read' },
      {
        id: '2',
        resource: 'users',
        action: 'write',
        scope: 'company',
        permissionCode: 'users:write',
      },
    ];
    render(<PermissionMatrix permissions={permissions as unknown as RolePermission[]} />);
    expect(screen.getByText('users')).toBeInTheDocument();
    expect(screen.getByText('read')).toBeInTheDocument();
    expect(screen.getByText('write')).toBeInTheDocument();
  });
});
