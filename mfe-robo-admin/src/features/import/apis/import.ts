import { apiManager } from '../../../core/api/apiManager';
import type {
  ImportBatch,
  ImportBatchListParams,
  ImportType,
  PaginatedImportBatchDetailResponse,
  PaginatedImportBatchResponse,
} from '../types/import.types';

const BASE_URL = '/v1/import';

export const importApi = {
  getBatches: (params?: ImportBatchListParams) =>
    apiManager.get<PaginatedImportBatchResponse>(BASE_URL, { params }),

  getBatchById: (id: string) => apiManager.get<ImportBatch>(`${BASE_URL}/${id}`),

  getBatchDetails: (
    id: string,
    params?: { page?: number; limit?: number; orderBy?: string; order?: 'ASC' | 'DESC' },
  ) => apiManager.get<PaginatedImportBatchDetailResponse>(`${BASE_URL}/${id}/details`, { params }),

  createBatch: async (type: ImportType, file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('type', type);

    const response = await apiManager.getInstance().post<ImportBatch>(BASE_URL, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data;
  },
};
