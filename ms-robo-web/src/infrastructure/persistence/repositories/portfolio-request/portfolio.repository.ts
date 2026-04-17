import { Inject, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository } from 'typeorm';
import { PortfolioEntity } from '@persistence/entities/portfolio/portfolio.entity';
import { updateAndReload } from '../shared/update-and-reload.utils';
import {
  PortfolioPort,
  CreatePortfolioData,
  UpdatePortfolioData,
  PortfolioPaginationOptions,
  PaginatedPortfolioResult,
  PortfolioWithRequestStatus,
  PortfolioWithSubmission,
  SubmissionData,
  PortfolioDetailData,
} from '@core/application/portfolio-request/ports';
import { PortfolioDetailEntity } from '@persistence/entities/portfolio/portfolio-detail.entity';
import { RiskLevel } from '@persistence/entities/enums/holdings.enum';
import { IdGeneratorPort } from '@core/application/shared/ports/id-generator.port';
import { ID_GENERATOR } from '@shared/constants/injection-tokens';
import { EntityTypes } from '@core/domain/shared/entity-types';
import { AccountRequestType } from '@persistence/entities/enums';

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
      status: data.status ?? undefined,
      isPrimary: data.isPrimary ?? undefined,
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

    // Query portfolios via QuestionSubmission with LEFT JOIN to get request status
    const queryBuilder = this.repository
      .createQueryBuilder('portfolio')
      .leftJoin('question_submissions', 'qs', 'qs.portfolio_id = portfolio.id')
      .leftJoin(
        'account_requests',
        'ar',
        `ar.details->>'suggestedPortfolioId' = portfolio.id AND ar.request_type IN (:...types)`,
        {
          types: [
            AccountRequestType.PORTFOLIO_ASSIGNMENT,
            AccountRequestType.PORTFOLIO_CHANGE,
          ],
        },
      )
      .select([
        'portfolio.id',
        'portfolio.name',
        'portfolio.description',
        'portfolio.riskLevel',
        'portfolio.userId',
        'portfolio.status',
        'portfolio.isPrimary',
        'portfolio.createdAt',
        'portfolio.updatedAt',
      ])
      .addSelect('ar.id', 'requestId')
      .addSelect('ar.status', 'requestStatus')
      .where('(qs.user_id = :userId OR portfolio.created_by = :userId)', {
        userId,
      })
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

    // Execute query
    const rawResults = await queryBuilder.getRawMany();

    // Get portfolio IDs for fetching full data with submissions
    const portfolioIds = rawResults.map((row) => row.portfolio_id);

    // Fetch full portfolios with submissions, answers and details
    const portfoliosWithSubmissions =
      portfolioIds.length > 0
        ? await this.repository.find({
            where: portfolioIds.map((id) => ({ id })),
            relations: [
              'submission',
              'submission.answers',
              'submission.answers.question',
              'details',
              'details.instrument',
            ],
          })
        : [];

    // Create a map for quick lookup
    const portfolioMap = new Map(
      portfoliosWithSubmissions.map((p) => [p.id, p]),
    );

    // Map results with submission and details data
    const data: PortfolioWithRequestStatus[] = rawResults.map((row) => {
      const fullPortfolio = portfolioMap.get(row.portfolio_id);
      return {
        portfolio: {
          id: row.portfolio_id,
          name: row.portfolio_name,
          description: row.portfolio_description,
          riskLevel: row.portfolio_risk_level,
          userId: row.portfolio_user_id,
          status: row.portfolio_status,
          isPrimary: row.portfolio_is_primary,
          createdAt: row.portfolio_created_at,
          updatedAt: row.portfolio_updated_at,
        } as PortfolioEntity,
        requestId: row.requestId ?? undefined,
        requestStatus: row.requestStatus ?? undefined,
        submission: this.mapSubmissionData(fullPortfolio?.submission),
        details: this.mapDetailsData(fullPortfolio?.details),
      };
    });

    return {
      data,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  private mapSubmissionData(
    submission: PortfolioEntity['submission'],
  ): SubmissionData | undefined {
    if (!submission) return undefined;

    return {
      id: submission.id,
      questionGoal: submission.questionGoal,
      answerDate: submission.answerDate,
      answers: submission.answers?.map((a) => ({
        questionId: a.questionId,
        questionName: a.question?.name ?? undefined,
        questionDetail: a.question?.questionDetail ?? undefined,
        answer: a.answer,
      })),
    };
  }

  private mapDetailsData(
    details: PortfolioDetailEntity[] | undefined,
  ): PortfolioDetailData[] | undefined {
    if (!details || details.length === 0) return undefined;

    return details.map((d) => ({
      id: d.id,
      lineId: d.lineId,
      name: d.name,
      instrumentId: d.instrumentId,
      instrumentName: d.instrument?.name ?? null,
      assetClass: d.assetClass,
      market: d.market,
      weightage: d.weightage,
    }));
  }

  async findByIdWithRequestStatus(
    id: string,
  ): Promise<PortfolioWithRequestStatus | null> {
    // First get request status
    const requestResult = await this.repository
      .createQueryBuilder('portfolio')
      .leftJoin(
        'account_requests',
        'ar',
        `ar.details->>'suggestedPortfolioId' = portfolio.id AND ar.request_type IN (:...types)`,
        {
          types: [
            AccountRequestType.PORTFOLIO_ASSIGNMENT,
            AccountRequestType.PORTFOLIO_CHANGE,
          ],
        },
      )
      .select(['portfolio.id'])
      .addSelect('ar.id', 'requestId')
      .addSelect('ar.status', 'requestStatus')
      .where('portfolio.id = :id', { id })
      .andWhere('portfolio.deletedAt IS NULL')
      .orderBy('ar.createdAt', 'DESC')
      .getRawOne();

    if (!requestResult) {
      return null;
    }

    // Fetch full portfolio with submission, answers and details
    const portfolio = await this.repository.findOne({
      where: { id, deletedAt: IsNull() },
      relations: [
        'submission',
        'submission.answers',
        'submission.answers.question',
        'details',
        'details.instrument',
      ],
    });

    if (!portfolio) {
      return null;
    }

    return {
      portfolio,
      requestId: requestResult.requestId ?? undefined,
      requestStatus: requestResult.requestStatus ?? undefined,
      submission: this.mapSubmissionData(portfolio.submission),
      details: this.mapDetailsData(portfolio.details),
    };
  }

  async isOwner(portfolioId: string, userId: string): Promise<boolean> {
    const count = await this.repository
      .createQueryBuilder('portfolio')
      .leftJoin('question_submissions', 'qs', 'qs.portfolio_id = portfolio.id')
      .where('portfolio.id = :portfolioId', { portfolioId })
      .andWhere('(qs.user_id = :userId OR portfolio.created_by = :userId)', {
        userId,
      })
      .andWhere('portfolio.deletedAt IS NULL')
      .getCount();

    return count > 0;
  }

  async update(
    id: string,
    data: UpdatePortfolioData,
  ): Promise<PortfolioEntity> {
    return updateAndReload(this.repository, id, data, 'Portfolio');
  }

  async softDelete(id: string): Promise<void> {
    await this.repository.softDelete(id);
  }

  async findPrimaryByUserId(userId: string): Promise<PortfolioEntity | null> {
    return this.repository.findOne({
      where: { userId, isPrimary: true, deletedAt: IsNull() },
    });
  }

  async countByUserId(userId: string): Promise<number> {
    return this.repository
      .createQueryBuilder('portfolio')
      .leftJoin('question_submissions', 'qs', 'qs.portfolio_id = portfolio.id')
      .where('(qs.user_id = :userId OR portfolio.created_by = :userId)', {
        userId,
      })
      .andWhere('portfolio.deletedAt IS NULL')
      .getCount();
  }
}
