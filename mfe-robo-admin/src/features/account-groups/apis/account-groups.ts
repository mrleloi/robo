import { apiManager } from '../../../core/api/apiManager';
import type {
  AccountGroup,
  AccountGroupListParams,
  AccountGroupMember,
  CreateAccountGroupDto,
  PaginatedAccountGroupResponse,
  UpdateAccountGroupDto,
} from '../types/account-group.types';

const BASE_URL = '/v1/account-groups';

export const accountGroupsApi = {
  getAll: (params?: AccountGroupListParams) =>
    apiManager.get<PaginatedAccountGroupResponse>(BASE_URL, { params }),

  getById: (id: string) => apiManager.get<AccountGroup>(`${BASE_URL}/${id}`),

  create: (data: CreateAccountGroupDto) => apiManager.post<AccountGroup>(BASE_URL, data),

  update: (id: string, data: UpdateAccountGroupDto) =>
    apiManager.patch<AccountGroup>(`${BASE_URL}/${id}`, data),

  delete: (id: string) => apiManager.delete(`${BASE_URL}/${id}`),

  getMembers: (id: string) =>
    apiManager.get<{ data: AccountGroupMember[] }>(`${BASE_URL}/${id}/accounts`),
};
