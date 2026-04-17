export interface User {
  id: string;
  username: string;
  roleId: string;
  role?: string;
  firstName?: string | null;
  lastName?: string | null;
  companyId: string;
  contactId?: string | null;
  createdAt: string;
  updatedAt: string;
  // Optional related entities
  agent?: {
    id: string;
    name: string | null;
    shortName?: string | null;
    nric?: string | null;
    tradeGroup?: string | null;
    tradeSource: string;
    branchId: string;
  } | null;
  client?: {
    id: string;
    name: string | null;
    shortName?: string | null;
    nric?: string | null;
    gender?: string | null;
    dateOfBirth?: string | null;
    status: string;
  } | null;
  account?: {
    id: string;
    name: string | null;
    accountGroupId: string;
    status: string;
    bankAccountNumber?: string | null;
    bankName?: string | null;
    bankCode?: string | null;
    beneficiaryName?: string | null;
  } | null;
}

export interface LoginCredentials {
  username: string;
  password: string;
}

export interface AuthState {
  user: User | null;
  token: string | null;
  refreshToken: string | null;
  tokenExpires: number | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
}

export interface AuthResponse {
  user: User;
  token: string;
  refreshToken: string;
  tokenExpires: number;
}
