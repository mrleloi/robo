import { useMemo } from 'react';

import { useAuthStore } from '../store/useAuthStore';
import { permissionSatisfies } from '../utils/permissions';

export function useHasPermission(permissionCode: string): boolean {
  const permissions = useAuthStore((state) => state.permissions);
  return useMemo(
    () => permissionSatisfies(permissions, permissionCode),
    [permissions, permissionCode],
  );
}

export function useHasAnyPermission(permissionCodes: string[]): boolean {
  const permissions = useAuthStore((state) => state.permissions);
  return useMemo(
    () => permissionCodes.some((code) => permissionSatisfies(permissions, code)),
    [permissions, permissionCodes],
  );
}

export function useHasAllPermissions(permissionCodes: string[]): boolean {
  const permissions = useAuthStore((state) => state.permissions);
  return useMemo(
    () => permissionCodes.every((code) => permissionSatisfies(permissions, code)),
    [permissions, permissionCodes],
  );
}
