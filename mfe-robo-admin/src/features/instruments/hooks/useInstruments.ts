import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

import { instrumentsApi } from '../apis/instruments';
import type {
  CreateInstrumentDto,
  InstrumentListParams,
  UpdateInstrumentDto,
} from '../types/instrument.types';

export const instrumentKeys = {
  all: ['instruments'] as const,
  lists: () => [...instrumentKeys.all, 'list'] as const,
  list: (params: unknown) => [...instrumentKeys.lists(), params] as const,
  details: () => [...instrumentKeys.all, 'detail'] as const,
  detail: (id: string) => [...instrumentKeys.details(), id] as const,
  prices: (id: string) => [...instrumentKeys.detail(id), 'prices'] as const,
};

export function useInstruments(params?: InstrumentListParams) {
  return useQuery({
    queryKey: instrumentKeys.list(params),
    queryFn: () => instrumentsApi.getAll(params),
  });
}

export function useInstrument(id: string) {
  return useQuery({
    queryKey: instrumentKeys.detail(id),
    queryFn: () => instrumentsApi.getById(id),
    enabled: !!id,
  });
}

export function usePriceHistory(instrumentId: string) {
  return useQuery({
    queryKey: instrumentKeys.prices(instrumentId),
    queryFn: () => instrumentsApi.getPriceHistory(instrumentId),
    enabled: !!instrumentId,
  });
}

export function useCreateInstrument() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: CreateInstrumentDto) => instrumentsApi.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: instrumentKeys.lists() });
      toast.success('Instrument created successfully');
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to create instrument');
    },
  });
}

export function useUpdateInstrument() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateInstrumentDto }) =>
      instrumentsApi.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: instrumentKeys.all });
      toast.success('Instrument updated successfully');
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to update instrument');
    },
  });
}

export function useDeleteInstrument() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => instrumentsApi.delete(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: instrumentKeys.lists() });
      toast.success('Instrument deleted successfully');
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to delete instrument');
    },
  });
}

export function useImportInstruments() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ file, mode }: { file: File; mode?: 'create' | 'upsert' }) =>
      instrumentsApi.bulkImport(file, mode),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: instrumentKeys.lists() });
      toast.success('Instruments imported successfully');
    },
    onError: (error: Error) => {
      toast.error(error.message || 'Failed to import instruments');
    },
  });
}
