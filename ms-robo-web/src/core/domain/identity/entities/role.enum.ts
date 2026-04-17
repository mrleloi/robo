export enum RoleEnum {
  User = 'user',
  TradingRepresentative = 'trading-representative',
  Staff = 'staff',
  BackOfficeUser = 'back-office-user',
  SystemAdministrator = 'system-administrator',
}

export const RoleIdToEnum: Record<number, RoleEnum> = {
  1: RoleEnum.User,
  2: RoleEnum.TradingRepresentative,
  3: RoleEnum.Staff,
  4: RoleEnum.BackOfficeUser,
  5: RoleEnum.SystemAdministrator,
};

export function getRoleFromId(roleId: number): RoleEnum | undefined {
  return RoleIdToEnum[roleId];
}
