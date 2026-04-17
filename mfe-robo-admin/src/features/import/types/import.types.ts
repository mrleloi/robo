export type ImportType =
  | 'client'
  | 'account'
  | 'instrument'
  | 'holdings'
  | 'exchange-rate'
  | 'agent'
  | 'settlement'
  | 'movement';

export const importTypeOptions: { label: string; value: ImportType }[] = [
  { label: 'Client', value: 'client' },
  { label: 'Account', value: 'account' },
  { label: 'Instrument', value: 'instrument' },
  { label: 'Holdings', value: 'holdings' },
  { label: 'Exchange Rate', value: 'exchange-rate' },
  { label: 'Agent', value: 'agent' },
  { label: 'Settlement', value: 'settlement' },
  { label: 'Movement', value: 'movement' },
];

export interface ImportBatch {
  id: string;
  type: ImportType;
  status: 'PENDING' | 'PROCESSING' | 'COMPLETED' | 'FAILED';
  fileName: string;
  totalRecords: number;
  successRecords: number;
  errorRecords: number;
  createdBy: string;
  createdAt: string;
  completedAt?: string;
}

export interface ImportBatchDetail {
  id: string;
  batchId: string;
  rowNumber: number;
  status: 'SUCCESS' | 'ERROR';
  data: Record<string, unknown>;
  errorMessage?: string;
}

export interface ImportBatchListParams {
  page?: number;
  limit?: number;
  type?: ImportType;
  status?: string;
  orderBy?: string;
  order?: 'ASC' | 'DESC';
}

export interface PaginatedImportBatchResponse {
  data: ImportBatch[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface PaginatedImportBatchDetailResponse {
  data: ImportBatchDetail[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}
