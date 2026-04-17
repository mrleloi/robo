import { useState } from 'react';

import { Chip, Modal, useOverlayState } from '@heroui/react';
import { Plus, Shield } from 'lucide-react';

import { PermissionGate } from '../../../core/auth/components/PermissionGate';
import { DataTable, type Column } from '../../../core/components/DataTable';
import { EmptyState } from '../../../core/components/EmptyState';
import { CompatButton as Button } from '../../../core/components/heroui-compat';
import { PageHeader } from '../../../core/components/PageHeader';
import { PermissionMatrix } from '../components/PermissionMatrix';
import { useRole, useRoles } from '../hooks/useUsers';
import type { Role } from '../types/user.types';

export default function RoleManagementPage() {
  const { data: roles = [], isLoading } = useRoles();
  const [selectedRoleId, setSelectedRoleId] = useState<string | null>(null);

  const columns: Column<Role>[] = [
    {
      key: 'displayName',
      label: 'Name',
      render: (_value, row) => (
        <div>
          <p className="font-medium">{row.displayName}</p>
          <p className="text-xs text-default-400">{row.name}</p>
        </div>
      ),
    },
    {
      key: 'userType',
      label: 'User Type',
      render: (value) => {
        const type = value as string;
        const colorMap: Record<string, 'accent' | 'default' | 'warning'> = {
          admin: 'accent',
          agent: 'default',
          client: 'warning',
        };
        return (
          <Chip variant="soft" size="sm" color={colorMap[type] ?? 'default'}>
            {type}
          </Chip>
        );
      },
    },
    {
      key: 'isSystem',
      label: 'System',
      render: (value) =>
        value ? (
          <Chip variant="soft" size="sm" color="warning">
            System
          </Chip>
        ) : (
          <span className="text-default-400">Custom</span>
        ),
    },
    {
      key: 'description',
      label: 'Description',
      render: (value) => (
        <span className="text-sm text-default-500">{(value as string) ?? '-'}</span>
      ),
    },
    {
      key: 'permissions',
      label: 'Permissions',
      render: (_value, row) => (
        <span className="text-sm">{row.permissions?.length ?? 0} permissions</span>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Roles"
        description="Manage roles and permissions"
        actions={
          <PermissionGate permission="roles:create">
            <Button variant="primary" startContent={<Plus size={16} />}>
              Add Role
            </Button>
          </PermissionGate>
        }
      />

      <DataTable<Role>
        columns={columns}
        data={roles}
        isLoading={isLoading}
        rowKey="id"
        onRowClick={(row) => setSelectedRoleId(row.id)}
        emptyState={
          <EmptyState
            icon={<Shield />}
            title="No roles found"
            description="No roles have been configured."
          />
        }
      />

      {selectedRoleId && (
        <RoleDetailModal roleId={selectedRoleId} onClose={() => setSelectedRoleId(null)} />
      )}
    </div>
  );
}

function RoleDetailContent({
  isLoading,
  permissions,
}: {
  readonly isLoading: boolean;
  readonly permissions: Role['permissions'];
}) {
  if (isLoading) {
    return <p className="text-default-400">Loading...</p>;
  }

  if (permissions) {
    return <PermissionMatrix permissions={permissions} />;
  }

  return <p className="text-default-400">No permissions data available.</p>;
}

function RoleDetailModal({
  roleId,
  onClose,
}: {
  readonly roleId: string;
  readonly onClose: () => void;
}) {
  const { data: role, isLoading } = useRole(roleId);

  const state = useOverlayState({
    isOpen: true,
    onOpenChange: (open) => {
      if (!open) onClose();
    },
  });

  return (
    <Modal state={state}>
      <Modal.Backdrop>
        <Modal.Container size="lg">
          <Modal.Dialog>
            <Modal.CloseTrigger />
            <Modal.Header>
              <div>
                <h3 className="text-lg font-semibold">{role?.displayName ?? 'Role Detail'}</h3>
                {role?.description && (
                  <p className="text-sm text-default-400 font-normal">{role.description}</p>
                )}
              </div>
            </Modal.Header>
            <Modal.Body className="pb-6">
              <RoleDetailContent isLoading={isLoading} permissions={role?.permissions} />
            </Modal.Body>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>
    </Modal>
  );
}
