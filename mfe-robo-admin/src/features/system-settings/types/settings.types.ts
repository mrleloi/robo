export interface SystemParameter {
  id: string;
  key: string;
  value: string;
  description: string | null;
  category: string;
  updatedAt: string;
}

export interface UpdateParameterDto {
  value: string;
}

export interface AuditLogEntry {
  id: string;
  userId: string;
  username: string;
  action: string;
  resource: string;
  resourceId: string;
  details: string | null;
  ipAddress: string | null;
  timestamp: string;
}

export interface AuditLogParams {
  page?: number;
  limit?: number;
  userId?: string;
  action?: string;
  resource?: string;
  startDate?: string;
  endDate?: string;
}

export interface PaginatedAuditLogs {
  data: AuditLogEntry[];
  total: number;
  page: number;
  limit: number;
}

export interface ChangePasswordDto {
  currentPassword: string;
  newPassword: string;
}
