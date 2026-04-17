import { apiManager } from '../../../core/api/apiManager';
import type {
  AuditLogParams,
  ChangePasswordDto,
  PaginatedAuditLogs,
  SystemParameter,
  UpdateParameterDto,
} from '../types/settings.types';

const PARAMS_BASE = '/v1/settings/parameters';
const AUDIT_BASE = '/v1/audit-logs';
const AUTH_BASE = '/v1/auth';

export const settingsApi = {
  // Parameters
  getParameters: () => apiManager.get<SystemParameter[]>(PARAMS_BASE),

  updateParameter: (id: string, data: UpdateParameterDto) =>
    apiManager.patch<SystemParameter>(`${PARAMS_BASE}/${id}`, data),

  // Audit Logs
  getAuditLogs: (params?: AuditLogParams) =>
    apiManager.get<PaginatedAuditLogs>(AUDIT_BASE, { params }),

  // Change Password
  changePassword: (data: ChangePasswordDto) =>
    apiManager.post(`${AUTH_BASE}/change-password`, data),
};
