export class RemovePermissionCommand {
  constructor(
    public readonly roleId: string,
    public readonly permissionCode: string,
  ) {}
}
