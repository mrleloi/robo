import { apiManager } from '../../../core/api/apiManager';
import type {
  BulkImportResult,
  CreateInstrumentDto,
  Instrument,
  InstrumentListParams,
  InstrumentPrice,
  PaginatedInstrumentResponse,
  UpdateInstrumentDto,
} from '../types/instrument.types';

const BASE_URL = '/v1/instruments';

export const instrumentsApi = {
  getAll: (params?: InstrumentListParams) =>
    apiManager.get<PaginatedInstrumentResponse>(BASE_URL, { params }),

  getById: (id: string) => apiManager.get<Instrument>(`${BASE_URL}/${id}`),

  create: (data: CreateInstrumentDto) => apiManager.post<Instrument>(BASE_URL, data),

  update: (id: string, data: UpdateInstrumentDto) =>
    apiManager.patch<Instrument>(`${BASE_URL}/${id}`, data),

  delete: (id: string) => apiManager.delete(`${BASE_URL}/${id}`),

  getPriceHistory: (id: string) =>
    apiManager.get<{ data: InstrumentPrice[] }>(`${BASE_URL}/${id}/prices`),

  bulkImport: async (file: File, mode: 'create' | 'upsert' = 'create') => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('mode', mode);

    const response = await apiManager
      .getInstance()
      .post<BulkImportResult>(`${BASE_URL}/import`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
    return response.data;
  },
};
