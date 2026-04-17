export interface RegisterUserPayload {
  loginId: string;
  nric: string;
  email: string;
  mobile_number: string;
}

export interface RegisterUserResult {
  status: 'success' | 'failed';
  code?: string;
  action: 'insert' | 'merge' | 'exists' | 'reject';
  username?: string;
  message?: string;
  details?: string;
  requestId: number | string;
  rule?: string;
  reason?: string;
}

export interface OnboardingApiPort {
  registerUser(payload: RegisterUserPayload): Promise<RegisterUserResult>;
}
