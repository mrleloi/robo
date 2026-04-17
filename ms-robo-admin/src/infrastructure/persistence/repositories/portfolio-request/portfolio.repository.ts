import { Inject, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository } from 'typeorm';
import {
  applyAuditFields,
  updateAndReload,
} from '@shared/utils/repository.utils';
import { PortfolioEntity } from '@persistence/entities/portfolio/portfolio.entity';
import {
  PortfolioPort,
  CreatePortfolioData,
  UpdatePortfolioData,
  PortfolioPaginationOptions,
  AdminPortfolioPaginationOptions,
  PaginatedPortfolioResult,
  PortfolioWithRequestStatus,
  PortfolioWithSubmission,
  PortfolioExportRow,
  PortfolioAllocationExportRow,
} from '@core/application/portfolio-request/ports';
import { RiskLevel } from '@persistence/entities/enums/holdings.enum';
import { IdGeneratorPort } from '@core/application/shared/ports/id-generator.port';
import { ID_GENERATOR } from '@shared/constants/injection-tokens';
import { EntityTypes } from '@core/domain/shared/entity-types';

@Injectable()
export class PortfolioRelationalRepository implements PortfolioPort {
  constructor(
    @InjectRepository(PortfolioEntity)
    private readonly repository: Repository<PortfolioEntity>,
    @Inject(ID_GENERATOR)
    private readonly idGenerator: IdGeneratorPort,
  ) {}

  async findById(id: string): Promise<PortfolioEntity | null> {
    return this.repository.findOne({
      where: { id },
      relations: [
        'company',
        'details',
        'submission',
        'submission.answers',
        'submission.answers.question',
      ],
    });
  }

  async findByIdWithSubmission(
    id: string,
  ): Promise<PortfolioWithSubmission | null> {
    const portfolio = await this.repository.findOne({
      where: { id, deletedAt: IsNull() },
      relations: ['submission'],
    });

    if (!portfolio) {
      return null;
    }

    return {
      portfolio,
      submission: portfolio.submission ?? null,
    };
  }

  async findByRiskLevel(riskLevel: RiskLevel): Promise<PortfolioEntity[]> {
    return this.repository.find({
      where: { riskLevel },
      relations: ['company'],
    });
  }

  async findByCompany(companyId: string): Promise<PortfolioEntity[]> {
    return this.repository.find({
      where: { companyId },
      relations: ['details'],
    });
  }

  async findByCompanyAndRiskLevel(
    companyId: string,
    riskLevel: RiskLevel,
  ): Promise<PortfolioEntity | null> {
    return this.repository.findOne({
      where: { companyId, riskLevel },
      relations: ['details'],
    });
  }

  async findModelPortfolioByCompanyAndRiskLevel(
    companyId: string,
    riskLevel: RiskLevel,
  ): Promise<PortfolioEntity | null> {
    // Model portfolios (templates) have no creator and no user owner
    const portfolio = await this.repository
      .createQueryBuilder('portfolio')
      .where('portfolio.company_id = :companyId', { companyId })
      .andWhere('portfolio.risk_level = :riskLevel', { riskLevel })
      .andWhere('portfolio.createdBy IS NULL')
      .andWhere('portfolio.userId IS NULL')
      .andWhere('portfolio.deletedAt IS NULL')
      .getOne();

    if (!portfolio) {
      return null;
    }

    // Load details with instruments for copying
    return this.repository.findOne({
      where: { id: portfolio.id },
      relations: ['details', 'details.instrument'],
    });
  }

  async create(data: CreatePortfolioData): Promise<PortfolioEntity> {
    const id = await this.idGenerator.generate(EntityTypes.PORTFOLIO);

    const entity = this.repository.create({
      id,
      companyId: data.companyId,
      riskLevel: data.riskLevel,
      name: data.name ?? null,
      description: data.description ?? null,
      agentId: data.agentId ?? null,
      userId: data.userId ?? null,
      status: data.status,
      isPrimary: data.isPrimary,
      createdBy: data.createdBy,
      createdIp: data.createdIp ?? '127.0.0.1',
    });

    return this.repository.save(entity);
  }

  async findByUserId(
    userId: string,
    options: PortfolioPaginationOptions,
  ): Promise<PaginatedPortfolioResult> {
    const { page, limit, sortBy = 'createdAt', sortOrder = 'DESC' } = options;
    const skip = (page - 1) * limit;

    const queryBuilder = this.repository
      .createQueryBuilder('portfolio')
      .where('portfolio.user_id = :userId', { userId })
      .andWhere('portfolio.deletedAt IS NULL');

    // Apply sorting
    const sortColumnMap: Record<string, string> = {
      name: 'portfolio.name',
      riskLevel: 'portfolio.riskLevel',
    };
    const sortColumn = sortColumnMap[sortBy] ?? 'portfolio.createdAt';
    queryBuilder.orderBy(sortColumn, sortOrder);

    // Get total count
    const total = await queryBuilder.getCount();

    // Apply pagination
    queryBuilder.skip(skip).take(limit);

    const portfolios = await queryBuilder.getMany();

    const data: PortfolioWithRequestStatus[] = portfolios.map((portfolio) => ({
      portfolio,
      userName: undefined,
    }));

    return {
      data,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async findByIdWithRequestStatus(
    id: string,
  ): Promise<PortfolioWithRequestStatus | null> {
    // Get userName from users table via direct userId FK
    const rawResult = await this.repository
      .createQueryBuilder('portfolio')
      .leftJoin('users', 'u', 'u.id = portfolio.user_id')
      .select(['portfolio.id'])
      .addSelect(`CONCAT(u."firstName", ' ', u."lastName")`, 'userName')
      .where('portfolio.id = :id', { id })
      .andWhere('portfolio.deletedAt IS NULL')
      .getRawOne();

    if (!rawResult) {
      return null;
    }

    // Fetch full portfolio entity with details for allocation display
    const portfolio = await this.repository.findOne({
      where: { id, deletedAt: IsNull() },
      relations: ['details', 'details.instrument'],
    });

    if (!portfolio) {
      return null;
    }

    return {
      portfolio,
      userName: rawResult.userName ?? undefined,
    };
  }

  async isOwner(portfolioId: string, userId: string): Promise<boolean> {
    const count = await this.repository
      .createQueryBuilder('portfolio')
      .where('portfolio.id = :portfolioId', { portfolioId })
      .andWhere('portfolio.user_id = :userId', { userId })
      .andWhere('portfolio.deletedAt IS NULL')
      .getCount();

    return count > 0;
  }

  async update(
    id: string,
    data: UpdatePortfolioData,
  ): Promise<PortfolioEntity> {
    const updateFields: Partial<PortfolioEntity> = {};

    if (data.name !== undefined) {
      updateFields.name = data.name;
    }
    if (data.description !== undefined) {
      updateFields.description = data.description;
    }
    if (data.riskLevel !== undefined) {
      updateFields.riskLevel = data.riskLevel;
    }
    if (data.status !== undefined) {
      updateFields.status = data.status;
    }
    if (data.isPrimary !== undefined) {
      updateFields.isPrimary = data.isPrimary;
    }
    applyAuditFields(updateFields, data);

    return updateAndReload(this.repository, id, updateFields, 'Portfolio');
  }

  async softDelete(id: string): Promise<void> {
    await this.repository.softDelete(id);
  }

  async countByUserId(userId: string): Promise<number> {
    return this.repository
      .createQueryBuilder('portfolio')
      .where('portfolio.user_id = :userId', { userId })
      .andWhere('portfolio.deletedAt IS NULL')
      .getCount();
  }

  async findAllPaginated(
    options: AdminPortfolioPaginationOptions,
  ): Promise<PaginatedPortfolioResult> {
    const {
      page,
      limit,
      sortBy = 'createdAt',
      sortOrder = 'DESC',
      search,
      riskLevel,
      companyId,
      status,
      userId,
    } = options;
    const skip = (page - 1) * limit;

    const queryBuilder = this.repository
      .createQueryBuilder('portfolio')
      .leftJoin('users', 'u', 'u.id = portfolio.user_id')
      .select([
        'portfolio.id',
        'portfolio.name',
        'portfolio.description',
        'portfolio.riskLevel',
        'portfolio.companyId',
        'portfolio.status',
        'portfolio.isPrimary',
        'portfolio.userId',
        'portfolio.createdAt',
        'portfolio.updatedAt',
      ])
      .addSelect(`CONCAT(u."firstName", ' ', u."lastName")`, 'userName')
      .where('portfolio.deletedAt IS NULL')
      .andWhere('portfolio.createdBy IS NOT NULL');

    // Apply filters
    if (search) {
      queryBuilder.andWhere(
        `(portfolio.name ILIKE :search OR CONCAT(u."firstName", ' ', u."lastName") ILIKE :search)`,
        { search: `%${search}%` },
      );
    }
    if (riskLevel) {
      queryBuilder.andWhere('portfolio.riskLevel = :riskLevel', { riskLevel });
    }
    if (companyId) {
      queryBuilder.andWhere('portfolio.companyId = :companyId', { companyId });
    }
    if (status) {
      queryBuilder.andWhere('portfolio.status = :status', { status });
    }
    if (userId) {
      queryBuilder.andWhere('portfolio.userId = :userId', { userId });
    }

    // Apply sorting
    const sortColumnMap: Record<string, string> = {
      name: 'portfolio.name',
      riskLevel: 'portfolio.riskLevel',
    };
    const sortColumn = sortColumnMap[sortBy] ?? 'portfolio.createdAt';
    queryBuilder.orderBy(sortColumn, sortOrder);

    // Get total count
    const total = await queryBuilder.getCount();

    // Apply pagination and execute
    queryBuilder.skip(skip).take(limit);
    const rawResults = await queryBuilder.getRawMany();

    const data: PortfolioWithRequestStatus[] = rawResults.map((row) => ({
      portfolio: {
        id: row.portfolio_id,
        name: row.portfolio_name,
        description: row.portfolio_description,
        riskLevel: row.portfolio_risk_level,
        companyId: row.portfolio_company_id,
        status: row.portfolio_status,
        isPrimary: row.portfolio_is_primary,
        userId: row.portfolio_user_id,
        createdAt: row.portfolio_created_at,
        updatedAt: row.portfolio_updated_at,
      } as PortfolioEntity,
      userName: row.userName ?? undefined,
    }));

    return {
      data,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async findAllForExport(): Promise<PortfolioExportRow[]> {
    // Raw SQL for reliability (avoids query-builder dotted-path resolution
    // issues inside COALESCE / subqueries).
    // portfolio.user_id → clients.user_id → client_accounts (priority=1 to
    // dedup joint holders) → account_holdings / account_balances.
    const sql = `
      SELECT
        p.id                                                   AS portfolio_id,
        COALESCE(CONCAT(u."firstName", ' ', u."lastName"), '') AS portfolio_assigned,
        COALESCE(c.id, '')                                     AS client_id,
        COALESCE(
          (SELECT SUM(h.b_value)
             FROM account_holdings h
             INNER JOIN client_accounts ca2 ON ca2.account_id = h.account_id AND ca2.priority = 1
             WHERE ca2.client_id = c.id), 0
        )                                                      AS portfolio_valuation,
        COALESCE(
          (SELECT SUM(b.b_amount)
             FROM account_balances b
             INNER JOIN client_accounts ca3 ON ca3.account_id = b.account_id AND ca3.priority = 1
             WHERE ca3.client_id = c.id), 0
        )                                                      AS cash_valuation,
        p.risk_level                                           AS risk_level,
        p.status                                               AS status,
        p.is_primary                                           AS is_primary,
        p.created_at                                           AS created_at
      FROM portfolios p
      LEFT JOIN users u    ON u.id = p.user_id
      LEFT JOIN clients c  ON c.user_id = p.user_id
      WHERE p.deleted_at IS NULL
        AND p.created_by IS NOT NULL
      ORDER BY p.created_at DESC
    `;

    const rows: Array<Record<string, unknown>> =
      await this.repository.manager.query(sql);

    return rows.map((row) => ({
      portfolioId: row.portfolio_id as string,
      portfolioAssigned: (row.portfolio_assigned as string) ?? '',
      clientId: (row.client_id as string) ?? '',
      portfolioValuation: Number(row.portfolio_valuation ?? 0),
      cashValuation: Number(row.cash_valuation ?? 0),
      riskLevel: row.risk_level as string,
      status: row.status as string,
      isPrimary: row.is_primary as boolean,
      createdAt: row.created_at as Date,
    }));
  }

  async findAllForAllocationExport(): Promise<PortfolioAllocationExportRow[]> {
    // Three-legged UNION ALL: holdings, cash, target-only rows.
    // Scope: primary portfolios only (p.is_primary = true). Joint-account
    // dedup via client_accounts.priority = 1. Product ID prefers ISIN, falls
    // back to instrument.id. See phase2-design-allocations.md §5.
    const sql = `
      -- 5.1 Holdings rows
      SELECT
        p.id                                               AS portfolio_id,
        COALESCE(c.id, '')                                 AS client_id,
        COALESCE(i.isin, i.id)                        AS product_id,
        COALESCE(i.name, '')                               AS instrument_name,
        h.quantity                                         AS qty,
        h.b_last_done_price                                AS price,
        COALESCE(h.b_value, 0)                             AS holding_value,
        pd.weightage                                       AS target_pct,
        'holding'                                          AS row_type
      FROM portfolios p
      LEFT JOIN clients c           ON c.user_id = p.user_id
      INNER JOIN client_accounts ca ON ca.client_id = c.id AND ca.priority = 1
      INNER JOIN account_holdings h ON h.account_id = ca.account_id
      INNER JOIN instruments i      ON i.id = h.instrument_id
      LEFT JOIN portfolio_details pd ON pd.portfolio_id = p.id
                                    AND pd.instrument_id = h.instrument_id
      WHERE p.deleted_at IS NULL
        AND p.is_primary = true

      UNION ALL

      -- 5.2 Cash rows (one per currency per portfolio)
      SELECT
        p.id                                               AS portfolio_id,
        COALESCE(c.id, '')                                 AS client_id,
        CONCAT('CASH-', b.f_currency)                      AS product_id,
        'Cash'                                             AS instrument_name,
        NULL                                               AS qty,
        NULL                                               AS price,
        COALESCE(b.b_amount, 0)                            AS holding_value,
        NULL                                               AS target_pct,
        'cash'                                             AS row_type
      FROM portfolios p
      LEFT JOIN clients c           ON c.user_id = p.user_id
      INNER JOIN client_accounts ca ON ca.client_id = c.id AND ca.priority = 1
      INNER JOIN account_balances b ON b.account_id = ca.account_id
      WHERE p.deleted_at IS NULL
        AND p.is_primary = true

      UNION ALL

      -- 5.3 Target rows with no matching holding
      SELECT
        p.id                                               AS portfolio_id,
        COALESCE(c.id, '')                                 AS client_id,
        COALESCE(i.isin, i.id)                        AS product_id,
        COALESCE(i.name, '')                               AS instrument_name,
        0                                                  AS qty,
        NULL                                               AS price,
        0                                                  AS holding_value,
        pd.weightage                                       AS target_pct,
        'target_only'                                      AS row_type
      FROM portfolios p
      INNER JOIN portfolio_details pd ON pd.portfolio_id = p.id
      INNER JOIN instruments i        ON i.id = pd.instrument_id
      LEFT JOIN clients c             ON c.user_id = p.user_id
      LEFT JOIN client_accounts ca    ON ca.client_id = c.id AND ca.priority = 1
      LEFT JOIN account_holdings h    ON h.account_id = ca.account_id
                                     AND h.instrument_id = pd.instrument_id
      WHERE p.deleted_at IS NULL
        AND p.is_primary = true
        AND h.id IS NULL

      ORDER BY portfolio_id ASC, row_type ASC, product_id ASC
    `;

    const rows: Array<Record<string, unknown>> =
      await this.repository.manager.query(sql);

    return rows.map((row) => ({
      portfolioId: row.portfolio_id as string,
      clientId: (row.client_id as string) ?? '',
      productId: row.product_id as string,
      instrumentName: (row.instrument_name as string) ?? '',
      qty: row.qty !== null && row.qty !== undefined ? Number(row.qty) : null,
      price:
        row.price !== null && row.price !== undefined
          ? Number(row.price)
          : null,
      holdingValue: Number(row.holding_value ?? 0),
      targetPct:
        row.target_pct !== null && row.target_pct !== undefined
          ? Number(row.target_pct)
          : null,
      rowType: row.row_type as 'holding' | 'cash' | 'target_only',
    }));
  }
}
