export interface Client {
  id: string;
  name: string | null;
  shortName: string | null;
  nric: string | null;
  gender: string | null;
  dateOfBirth: string | null;
  status: string;
  userId: string;
  createdAt: string;
  updatedAt: string;
}

export interface ClientAccount {
  id: string;
  name: string | null;
  accountGroupId: string;
  status: string;
  clientId: string;
}

export interface ClientListParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
  sortBy?: string;
  order?: 'asc' | 'desc';
}

export interface PaginatedClientResponse {
  data: Client[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}
