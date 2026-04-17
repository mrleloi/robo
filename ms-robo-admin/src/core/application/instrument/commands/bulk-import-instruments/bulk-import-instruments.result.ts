export interface BulkImportError {
  row: number;
  field?: string;
  message: string;
}

export interface BulkImportInstrumentsResult {
  total: number;
  created: number;
  updated: number;
  failed: number;
  errors: BulkImportError[];
}
