import { apiManager } from '../../../core/api/apiManager';
import type { Client, ClientListParams, PaginatedClientResponse } from '../types/client.types';

const BASE_URL = '/v1/clients';

export const clientsApi = {
  getAll: (params?: ClientListParams) =>
    apiManager.get<PaginatedClientResponse>(BASE_URL, { params }),

  getById: (id: string) => apiManager.get<Client>(`${BASE_URL}/${id}`),

  create: (data: Partial<Client>) => apiManager.post<Client>(BASE_URL, data),

  update: (id: string, data: Partial<Client>) =>
    apiManager.patch<Client>(`${BASE_URL}/${id}`, data),

  delete: (id: string) => apiManager.delete(`${BASE_URL}/${id}`),
};
