export interface AccountGroup {
  id: string;
  name: string;
  description: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AccountGroupListParams {
  page?: number;
  limit?: number;
  search?: string;
  sortBy?: string;
  order?: 'asc' | 'desc';
}

export interface PaginatedAccountGroupResponse {
  data: AccountGroup[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface CreateAccountGroupDto {
  name: string;
  description?: string;
}

export interface UpdateAccountGroupDto {
  name?: string;
  description?: string;
}

export interface AccountGroupMember {
  id: string;
  name: string | null;
  status: string;
  clientId: string;
}
