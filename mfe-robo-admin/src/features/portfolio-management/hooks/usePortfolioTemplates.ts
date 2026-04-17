import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

import { portfolioTemplatesApi } from '../apis/portfolio-templates';
import type {
  CreatePortfolioTemplateDto,
  PortfolioTemplateListParams,
  UpdatePortfolioTemplateDto,
} from '../types/portfolio-template.types';

export const portfolioTemplateKeys = {
  all: ['portfolio-templates'] as const,
  lists: () => [...portfolioTemplateKeys.all, 'list'] as const,
  list: (params: unknown) => [...portfolioTemplateKeys.lists(), params] as const,
  details: () => [...portfolioTemplateKeys.all, 'detail'] as const,
  detail: (id: string) => [...portfolioTemplateKeys.details(), id] as const,
};

export function usePortfolioTemplates(params?: PortfolioTemplateListParams) {
  return useQuery({
    queryKey: portfolioTemplateKeys.list(params),
    queryFn: () => portfolioTemplatesApi.getAll(params),
  });
}

export function usePortfolioTemplate(id: string) {
  return useQuery({
    queryKey: portfolioTemplateKeys.detail(id),
    queryFn: () => portfolioTemplatesApi.getById(id),
    enabled: !!id,
  });
}

export function useCreatePortfolioTemplate() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: CreatePortfolioTemplateDto) => portfolioTemplatesApi.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: portfolioTemplateKeys.lists() });
      toast.success('Portfolio template created successfully');
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to create portfolio template');
    },
  });
}

export function useUpdatePortfolioTemplate() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdatePortfolioTemplateDto }) =>
      portfolioTemplatesApi.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: portfolioTemplateKeys.all });
      toast.success('Portfolio template updated successfully');
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to update portfolio template');
    },
  });
}

export function useDeletePortfolioTemplate() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => portfolioTemplatesApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: portfolioTemplateKeys.lists() });
      toast.success('Portfolio template deleted successfully');
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to delete portfolio template');
    },
  });
}
