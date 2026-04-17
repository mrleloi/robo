import { PermissionScope } from '@core/domain/authorization/value-objects/permission.vo';

export interface CreateRolePermission {
  code: string;
  scope?: PermissionScope;
}

export class CreateRoleCommand {
  constructor(
    public readonly name: string,
    public readonly displayName: string,
    public readonly description: string | null = null,
    public readonly permissions: CreateRolePermission[] = [],
  ) {}
}
