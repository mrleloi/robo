import { useAuthStore } from '../store/useAuthStore';
import { permissionSatisfies } from '../utils/permissions';

export function usePermissions() {
  const permissions = useAuthStore((state) => state.permissions);
  const fetchPermissions = useAuthStore((state) => state.fetchPermissions);

  const hasPermission = (code: string) => permissionSatisfies(permissions, code);
  const hasAnyPermission = (codes: string[]) =>
    codes.some((code) => permissionSatisfies(permissions, code));
  const hasAllPermissions = (codes: string[]) =>
    codes.every((code) => permissionSatisfies(permissions, code));

  return { permissions, hasPermission, hasAnyPermission, hasAllPermissions, fetchPermissions };
}
