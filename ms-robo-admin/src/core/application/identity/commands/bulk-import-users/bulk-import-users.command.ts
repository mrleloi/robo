export interface UserImportRow {
  username: string;
  password?: string;
  roleId?: string;
  firstName?: string;
  lastName?: string;
  companyId: string;
  contactId?: string;
}

export class BulkImportUsersCommand {
  constructor(
    public readonly users: UserImportRow[],
    public readonly mode: 'create' | 'upsert' = 'create',
  ) {}
}
