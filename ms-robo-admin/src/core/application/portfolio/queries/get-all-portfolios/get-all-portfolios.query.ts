export class GetAllPortfoliosQuery {
  constructor(
    public readonly page: number = 1,
    public readonly limit: number = 20,
    public readonly sortBy: string = 'createdAt',
    public readonly sortOrder: 'ASC' | 'DESC' = 'DESC',
    public readonly search?: string,
    public readonly riskLevel?: string,
    public readonly companyId?: string,
    public readonly status?: string,
    public readonly userId?: string,
  ) {}
}
