export class GetRoleByIdQuery {
  constructor(
    public readonly roleId: string,
    public readonly includePermissions: boolean = true,
  ) {}
}
