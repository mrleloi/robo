export class GetClientsQuery {
  constructor(
    public readonly filters: { search?: string; status?: string },
    public readonly options?: {
      page?: number;
      limit?: number;
      sortBy?: string;
      sortOrder?: 'ASC' | 'DESC';
    },
  ) {}
}
