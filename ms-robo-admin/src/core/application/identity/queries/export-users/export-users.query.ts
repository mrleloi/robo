export class ExportUsersQuery {
  constructor(
    public readonly format: 'csv' | 'json',
    public readonly filterOptions?: { role?: string } | null,
  ) {}
}
