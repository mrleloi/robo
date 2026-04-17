import { apiManager } from '../../../core/api/apiManager';
import type {
  AdminUser,
  BulkImportResult,
  CreateRoleDto,
  CreateUserDto,
  GetUsersParams,
  ManagedClient,
  Role,
  UpdateRoleDto,
  UpdateUserDto,
} from '../types/user.types';

const USERS_BASE = '/v1/users';
const ROLES_BASE = '/v1/roles';

export const usersApi = {
  getAll: (params?: GetUsersParams) => apiManager.get<AdminUser[]>(USERS_BASE, { params }),

  getById: (id: string) => apiManager.get<AdminUser>(`${USERS_BASE}/${id}`),

  create: (data: CreateUserDto) => apiManager.post<AdminUser>(USERS_BASE, data),

  update: (id: string, data: UpdateUserDto) =>
    apiManager.patch<AdminUser>(`${USERS_BASE}/${id}`, data),

  delete: (id: string) => apiManager.delete(`${USERS_BASE}/${id}`),

  getManagedClients: (userId: string) =>
    apiManager.get<ManagedClient[]>(`${USERS_BASE}/${userId}/managed-clients`),

  getAssignableClients: (userId: string, search?: string) =>
    apiManager.get<ManagedClient[]>(`${USERS_BASE}/${userId}/assignable-clients`, {
      params: search ? { search } : undefined,
    }),

  assignManagedClient: (userId: string, clientId: string) =>
    apiManager.post(`${USERS_BASE}/${userId}/managed-clients`, { clientId }),

  removeManagedClient: (userId: string, clientId: string) =>
    apiManager.delete(`${USERS_BASE}/${userId}/managed-clients/${clientId}`),

  exportUsers: (params?: GetUsersParams & { format?: 'csv' | 'json' }) =>
    apiManager.getInstance().get(`${USERS_BASE}/export`, { params, responseType: 'blob' }),

  importUsers: (file: File, mode: 'create' | 'upsert' = 'create') => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('mode', mode);
    return apiManager
      .getInstance()
      .post<BulkImportResult>(`${USERS_BASE}/import`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      .then((res) => res.data);
  },
};

export const rolesApi = {
  getAll: () => apiManager.get<Role[]>(ROLES_BASE),

  getById: (id: string) => apiManager.get<Role>(`${ROLES_BASE}/${id}`),

  create: (data: CreateRoleDto) => apiManager.post<Role>(ROLES_BASE, data),

  update: (id: string, data: UpdateRoleDto) => apiManager.patch<Role>(`${ROLES_BASE}/${id}`, data),

  delete: (id: string) => apiManager.delete(`${ROLES_BASE}/${id}`),
};
