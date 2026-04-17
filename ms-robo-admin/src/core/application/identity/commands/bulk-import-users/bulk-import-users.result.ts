export interface BulkImportUserError {
  row: number;
  field?: string;
  message: string;
}

export interface BulkImportUsersResult {
  total: number;
  created: number;
  updated: number;
  failed: number;
  errors: BulkImportUserError[];
}
