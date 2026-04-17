import { login, type LoginRequest, type LoginResponse } from '@/apis/auth/login';
import { apiManager } from '@/managers/apiManager';
import { useMutation } from '@tanstack/react-query';

export function useLogin() {
  return useMutation({
    mutationFn: (payload: LoginRequest) => login(payload),
    onSuccess: (data: LoginResponse) => {
      apiManager.setTokens({
        accessToken: data.token,
        refreshToken: data.refreshToken,
      });
    },
  });
}
