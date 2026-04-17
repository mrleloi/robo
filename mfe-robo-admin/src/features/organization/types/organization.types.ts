export interface Company {
  id: string;
  name: string;
  shortName: string | null;
  status: string;
  createdAt: string;
}

export interface Branch {
  id: string;
  name: string;
  companyId: string;
  companyName?: string;
  status: string;
  createdAt: string;
}

export interface Agent {
  id: string;
  name: string | null;
  shortName: string | null;
  branchId: string;
  branchName?: string;
  tradeSource: string;
  createdAt: string;
}

export interface TrCode {
  id: string;
  code: string;
  agentId: string;
  agentName?: string;
  createdAt: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface ListParams {
  page?: number;
  limit?: number;
  search?: string;
  orderBy?: string;
  order?: 'ASC' | 'DESC';
}

export interface CreateCompanyDto {
  name: string;
  shortName?: string;
}

export interface CreateBranchDto {
  name: string;
  companyId: string;
}

export interface CreateAgentDto {
  name?: string;
  shortName?: string;
  branchId: string;
  tradeSource?: string;
}

export interface CreateTrCodeDto {
  code: string;
  agentId: string;
}
