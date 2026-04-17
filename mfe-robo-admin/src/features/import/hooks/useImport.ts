import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

import { importApi } from '../apis/import';
import type { ImportBatchListParams, ImportType } from '../types/import.types';

export const importKeys = {
  all: ['import'] as const,
  lists: () => [...importKeys.all, 'list'] as const,
  list: (params: unknown) => [...importKeys.lists(), params] as const,
  details: () => [...importKeys.all, 'detail'] as const,
  detail: (id: string) => [...importKeys.details(), id] as const,
  batchDetails: (id: string, params: unknown) =>
    [...importKeys.detail(id), 'details', params] as const,
};

export function useImportBatches(params?: ImportBatchListParams) {
  return useQuery({
    queryKey: importKeys.list(params),
    queryFn: () => importApi.getBatches(params),
  });
}

export function useImportBatch(id: string) {
  return useQuery({
    queryKey: importKeys.detail(id),
    queryFn: () => importApi.getBatchById(id),
    enabled: !!id,
  });
}

export function useImportBatchDetails(
  id: string,
  params?: { page?: number; limit?: number; orderBy?: string; order?: 'ASC' | 'DESC' },
) {
  return useQuery({
    queryKey: importKeys.batchDetails(id, params),
    queryFn: () => importApi.getBatchDetails(id, params),
    enabled: !!id,
  });
}

export function useCreateImportBatch() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ type, file }: { type: ImportType; file: File }) =>
      importApi.createBatch(type, file),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: importKeys.lists() });
      toast.success('Import completed successfully');
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to import file');
    },
  });
}
