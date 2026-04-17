import { useMemo } from 'react';

import { useAuthStore } from '../store/useAuthStore';
import { RoleNames } from '../utils/permissions';

export function useCurrentUser() {
  const user = useAuthStore((state) => state.user);
  const roleName = user?.role?.name ?? '';

  const roleInfo = useMemo(
    () => ({
      isSystemAdmin: roleName === RoleNames.SYSTEM_ADMINISTRATOR,
      isBackOffice: roleName === RoleNames.BACK_OFFICE_USER,
      isTR: roleName === RoleNames.TRADING_REPRESENTATIVE,
      isStaff: roleName === RoleNames.STAFF,
      isClient: roleName === RoleNames.USER,
    }),
    [roleName],
  );

  return { user, role: user?.role, ...roleInfo };
}
