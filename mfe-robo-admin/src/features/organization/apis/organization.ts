import { apiManager } from '../../../core/api/apiManager';
import type {
  Agent,
  Branch,
  Company,
  CreateAgentDto,
  CreateBranchDto,
  CreateCompanyDto,
  CreateTrCodeDto,
  ListParams,
  PaginatedResponse,
  TrCode,
} from '../types/organization.types';

export const organizationApi = {
  // Companies
  getCompanies: (params?: ListParams) =>
    apiManager.get<PaginatedResponse<Company>>('/v1/companies', { params }),

  createCompany: (data: CreateCompanyDto) => apiManager.post<Company>('/v1/companies', data),

  // Branches
  getBranches: (params?: ListParams & { companyId?: string }) =>
    apiManager.get<PaginatedResponse<Branch>>('/v1/branches', { params }),

  createBranch: (data: CreateBranchDto) => apiManager.post<Branch>('/v1/branches', data),

  // Agents
  getAgents: (params?: ListParams & { branchId?: string }) =>
    apiManager.get<PaginatedResponse<Agent>>('/v1/agents', { params }),

  createAgent: (data: CreateAgentDto) => apiManager.post<Agent>('/v1/agents', data),

  // TR Codes
  getTrCodes: (params?: ListParams & { agentId?: string }) =>
    apiManager.get<PaginatedResponse<TrCode>>('/v1/tr-codes', { params }),

  createTrCode: (data: CreateTrCodeDto) => apiManager.post<TrCode>('/v1/tr-codes', data),
};
