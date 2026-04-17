import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

import { organizationApi } from '../apis/organization';
import type {
  CreateAgentDto,
  CreateBranchDto,
  CreateCompanyDto,
  CreateTrCodeDto,
  ListParams,
} from '../types/organization.types';

export const orgKeys = {
  companies: {
    all: ['companies'] as const,
    list: (params: unknown) => [...orgKeys.companies.all, 'list', params] as const,
  },
  branches: {
    all: ['branches'] as const,
    list: (params: unknown) => [...orgKeys.branches.all, 'list', params] as const,
  },
  agents: {
    all: ['agents'] as const,
    list: (params: unknown) => [...orgKeys.agents.all, 'list', params] as const,
  },
  trCodes: {
    all: ['trCodes'] as const,
    list: (params: unknown) => [...orgKeys.trCodes.all, 'list', params] as const,
  },
};

// Companies
export function useCompanies(params?: ListParams) {
  return useQuery({
    queryKey: orgKeys.companies.list(params),
    queryFn: () => organizationApi.getCompanies(params),
  });
}

export function useCreateCompany() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateCompanyDto) => organizationApi.createCompany(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: orgKeys.companies.all });
      toast.success('Company created successfully');
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to create company');
    },
  });
}

// Branches
export function useBranches(params?: ListParams & { companyId?: string }) {
  return useQuery({
    queryKey: orgKeys.branches.list(params),
    queryFn: () => organizationApi.getBranches(params),
  });
}

export function useCreateBranch() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateBranchDto) => organizationApi.createBranch(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: orgKeys.branches.all });
      toast.success('Branch created successfully');
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to create branch');
    },
  });
}

// Agents
export function useAgents(params?: ListParams & { branchId?: string }) {
  return useQuery({
    queryKey: orgKeys.agents.list(params),
    queryFn: () => organizationApi.getAgents(params),
  });
}

export function useCreateAgent() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateAgentDto) => organizationApi.createAgent(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: orgKeys.agents.all });
      toast.success('Agent created successfully');
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to create agent');
    },
  });
}

// TR Codes
export function useTrCodes(params?: ListParams & { agentId?: string }) {
  return useQuery({
    queryKey: orgKeys.trCodes.list(params),
    queryFn: () => organizationApi.getTrCodes(params),
  });
}

export function useCreateTrCode() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateTrCodeDto) => organizationApi.createTrCode(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: orgKeys.trCodes.all });
      toast.success('TR Code created successfully');
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to create TR Code');
    },
  });
}
