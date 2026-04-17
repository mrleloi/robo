import { trApi, type CreateRiskProfileRequestPayload } from '@/apis/tr';
import { useMutation, useQueryClient } from '@tanstack/react-query';

export function useTrRiskProfileRequest() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: CreateRiskProfileRequestPayload) =>
      trApi.createRiskProfileRequest(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['portfolioRequests'] });
    },
  });
}
