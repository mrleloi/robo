import { PermissionScope } from '@core/domain/authorization/value-objects/permission.vo';

export class AddPermissionCommand {
  constructor(
    public readonly roleId: string,
    public readonly permissionCode: string,
    public readonly scope: PermissionScope = 'global',
  ) {}
}
