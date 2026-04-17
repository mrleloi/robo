import { useMemo } from 'react';

import { Checkbox, Chip } from '@heroui/react';
import { Check } from 'lucide-react';

import type { RolePermission } from '../types/user.types';

interface PermissionMatrixProps {
  readonly permissions: RolePermission[];
  readonly editable?: boolean;
  readonly selectedPermissionIds?: Set<string>;
  readonly onTogglePermission?: (permissionId: string) => void;
}

interface GroupedPermissions {
  resource: string;
  permissions: RolePermission[];
}

export function PermissionMatrix({
  permissions,
  editable = false,
  selectedPermissionIds,
  onTogglePermission,
}: PermissionMatrixProps) {
  const grouped = useMemo<GroupedPermissions[]>(() => {
    const map = new Map<string, RolePermission[]>();
    for (const perm of permissions) {
      const existing = map.get(perm.resource) ?? [];
      existing.push(perm);
      map.set(perm.resource, existing);
    }
    return Array.from(map.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([resource, perms]) => ({ resource, permissions: perms }));
  }, [permissions]);

  if (permissions.length === 0) {
    return <p className="text-sm text-default-400">No permissions assigned.</p>;
  }

  const scopeColor: Record<string, 'success' | 'accent' | 'warning' | 'default'> = {
    global: 'success',
    company: 'accent',
    branch: 'warning',
    own: 'default',
  };

  return (
    <div className="border border-default-200 rounded-lg overflow-hidden">
      <table className="w-full text-sm">
        <thead>
          <tr className="bg-default-100">
            {editable && <th className="px-3 py-2 text-left w-10" />}
            <th className="px-3 py-2 text-left font-semibold">Resource</th>
            <th className="px-3 py-2 text-left font-semibold">Action</th>
            <th className="px-3 py-2 text-left font-semibold">Scope</th>
            {!editable && <th className="px-3 py-2 text-center font-semibold w-16">Granted</th>}
          </tr>
        </thead>
        <tbody className="divide-y divide-default-200">
          {grouped.map((group) =>
            group.permissions.map((perm, idx) => (
              <tr key={perm.id} className="hover:bg-default-50">
                {editable && (
                  <td className="px-3 py-2">
                    <Checkbox
                      isSelected={selectedPermissionIds?.has(perm.id)}
                      onChange={() => onTogglePermission?.(perm.id)}
                      aria-label={`Toggle ${perm.permissionCode}`}
                    />
                  </td>
                )}
                <td className="px-3 py-2 font-medium">{idx === 0 ? group.resource : ''}</td>
                <td className="px-3 py-2">{perm.action}</td>
                <td className="px-3 py-2">
                  <Chip size="sm" variant="soft" color={scopeColor[perm.scope] ?? 'default'}>
                    {perm.scope}
                  </Chip>
                </td>
                {!editable && (
                  <td className="px-3 py-2 text-center">
                    <Check size={16} className="inline text-success" />
                  </td>
                )}
              </tr>
            )),
          )}
        </tbody>
      </table>
    </div>
  );
}
