import { Inject, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, IsNull, Repository } from 'typeorm';
import { Decimal } from 'decimal.js';
import { PortfolioEntity } from '@persistence/entities/portfolio/portfolio.entity';
import { PortfolioDetailEntity } from '@persistence/entities/portfolio/portfolio-detail.entity';
import {
  PortfolioTemplatePort,
  CreateTemplateData,
  UpdateTemplateData,
  TemplatePaginationOptions,
  PaginatedTemplateResult,
  PortfolioTemplateResult,
  PortfolioTemplateWithDetails,
  TemplateDetailResult,
} from '@core/application/portfolio-template/ports';
import { IdGeneratorPort } from '@core/application/shared/ports/id-generator.port';
import { ID_GENERATOR } from '@shared/constants/injection-tokens';
import { EntityTypes } from '@core/domain/shared/entity-types';

@Injectable()
export class PortfolioTemplateRelationalRepository
  implements PortfolioTemplatePort
{
  constructor(
    @InjectRepository(PortfolioEntity)
    private readonly portfolioRepository: Repository<PortfolioEntity>,
    @InjectRepository(PortfolioDetailEntity)
    private readonly detailRepository: Repository<PortfolioDetailEntity>,
    @Inject(ID_GENERATOR)
    private readonly idGenerator: IdGeneratorPort,
    private readonly dataSource: DataSource,
  ) {}

  async findTemplates(
    options: TemplatePaginationOptions,
  ): Promise<PaginatedTemplateResult> {
    const {
      page,
      limit,
      companyId,
      riskLevel,
      search,
      orderBy = 'createdAt',
      order = 'DESC',
    } = options;
    const skip = (page - 1) * limit;

    // Templates are portfolios with no creator and no user owner
    const queryBuilder = this.portfolioRepository
      .createQueryBuilder('portfolio')
      .where('portfolio.createdBy IS NULL')
      .andWhere('portfolio.userId IS NULL')
      .andWhere('portfolio.deletedAt IS NULL');

    // Apply filters
    if (companyId) {
      queryBuilder.andWhere('portfolio.companyId = :companyId', { companyId });
    }
    if (riskLevel) {
      queryBuilder.andWhere('portfolio.riskLevel = :riskLevel', { riskLevel });
    }
    if (search) {
      queryBuilder.andWhere(
        '(portfolio.name ILIKE :search OR portfolio.description ILIKE :search)',
        { search: `%${search}%` },
      );
    }

    // Apply sorting using entity property names
    const sortColumnMap: Record<string, string> = {
      name: 'portfolio.name',
      riskLevel: 'portfolio.riskLevel',
    };
    const sortColumn = sortColumnMap[orderBy] ?? 'portfolio.createdAt';
    queryBuilder.orderBy(sortColumn, order);

    // Apply pagination
    queryBuilder.skip(skip).take(limit);

    // Get results and count in one query
    const [portfolios, total] = await queryBuilder.getManyAndCount();

    // Map to result type
    const data: PortfolioTemplateResult[] = portfolios.map((p) => ({
      id: p.id,
      name: p.name,
      description: p.description,
      companyId: p.companyId,
      riskLevel: p.riskLevel,
      createdAt: p.createdAt,
      updatedAt: p.updatedAt,
    }));

    return {
      data,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  async findTemplateById(
    id: string,
  ): Promise<PortfolioTemplateWithDetails | null> {
    // Verify it's a template (no creator and no user owner)
    const isTemplate = await this.portfolioRepository
      .createQueryBuilder('portfolio')
      .where('portfolio.id = :id', { id })
      .andWhere('portfolio.createdBy IS NULL')
      .andWhere('portfolio.userId IS NULL')
      .andWhere('portfolio.deletedAt IS NULL')
      .getCount();

    if (isTemplate === 0) {
      return null;
    }

    // Fetch portfolio with details and instruments
    const portfolio = await this.portfolioRepository.findOne({
      where: { id, deletedAt: IsNull() },
      relations: ['details', 'details.instrument'],
    });

    if (!portfolio) {
      return null;
    }

    // Sort details by lineId
    const sortedDetails = [...(portfolio.details ?? [])];
    sortedDetails.sort((a, b) => a.lineId - b.lineId);

    return {
      id: portfolio.id,
      name: portfolio.name,
      description: portfolio.description,
      companyId: portfolio.companyId,
      riskLevel: portfolio.riskLevel,
      createdAt: portfolio.createdAt,
      updatedAt: portfolio.updatedAt,
      details: sortedDetails.map((d) => this.mapDetailToResult(d)),
    };
  }

  async createTemplate(
    data: CreateTemplateData,
  ): Promise<PortfolioTemplateWithDetails> {
    return this.dataSource.transaction(async (manager) => {
      const portfolioRepo = manager.getRepository(PortfolioEntity);
      const detailRepo = manager.getRepository(PortfolioDetailEntity);

      // Generate portfolio ID
      const portfolioId = await this.idGenerator.generate(
        EntityTypes.PORTFOLIO,
      );

      // Create portfolio entity
      const portfolio = portfolioRepo.create({
        id: portfolioId,
        name: data.name,
        description: data.description ?? null,
        companyId: data.companyId,
        riskLevel: data.riskLevel,
        agentId: null, // Templates have no agent
      });
      await portfolioRepo.save(portfolio);

      // Create detail entities
      const details: PortfolioDetailEntity[] = [];
      for (const detail of data.details) {
        const detailId = await this.idGenerator.generate(
          EntityTypes.PORTFOLIO_DETAIL,
        );

        const detailEntity = detailRepo.create({
          id: detailId,
          portfolioId,
          lineId: detail.lineId,
          name: detail.name ?? null,
          instrumentId: detail.instrumentId ?? null,
          assetClass: detail.assetClass ?? null,
          market: detail.market ?? null,
          weightage: new Decimal(detail.weightage).dividedBy(100), // Convert % to decimal
        });
        details.push(detailEntity);
      }
      await detailRepo.save(details);

      // Sort details by lineId
      const sortedDetails = [...details];
      sortedDetails.sort((a, b) => a.lineId - b.lineId);

      return {
        id: portfolio.id,
        name: portfolio.name,
        description: portfolio.description,
        companyId: portfolio.companyId,
        riskLevel: portfolio.riskLevel,
        createdAt: portfolio.createdAt,
        updatedAt: portfolio.updatedAt,
        details: sortedDetails.map((d) => this.mapDetailToResult(d)),
      };
    });
  }

  async updateTemplate(
    id: string,
    data: UpdateTemplateData,
  ): Promise<PortfolioTemplateWithDetails> {
    return this.dataSource.transaction(async (manager) => {
      const portfolioRepo = manager.getRepository(PortfolioEntity);
      const detailRepo = manager.getRepository(PortfolioDetailEntity);

      // Update portfolio fields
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

      if (Object.keys(updateFields).length > 0) {
        await portfolioRepo.update(id, updateFields);
      }

      // Replace details if provided
      let savedDetails: PortfolioDetailEntity[] = [];
      if (data.details !== undefined) {
        // Delete existing details (hard delete for replacement)
        await detailRepo.delete({ portfolioId: id });

        // Create new details
        const details: PortfolioDetailEntity[] = [];
        for (const detail of data.details) {
          const detailId = await this.idGenerator.generate(
            EntityTypes.PORTFOLIO_DETAIL,
          );

          const detailEntity = detailRepo.create({
            id: detailId,
            portfolioId: id,
            lineId: detail.lineId,
            name: detail.name ?? null,
            instrumentId: detail.instrumentId ?? null,
            assetClass: detail.assetClass ?? null,
            market: detail.market ?? null,
            weightage: new Decimal(detail.weightage).dividedBy(100),
          });
          details.push(detailEntity);
        }
        savedDetails = await detailRepo.save(details);
      }

      // Fetch updated portfolio within transaction context
      const portfolio = await portfolioRepo.findOne({
        where: { id },
        relations:
          data.details === undefined ? ['details', 'details.instrument'] : [],
      });

      if (!portfolio) {
        throw new Error(`Template ${id} not found after update`);
      }

      // If details were replaced, use saved details; otherwise use fetched ones
      const unsortedDetails =
        data.details !== undefined ? savedDetails : (portfolio.details ?? []);
      const resultDetails = [...unsortedDetails];
      resultDetails.sort((a, b) => a.lineId - b.lineId);

      return {
        id: portfolio.id,
        name: portfolio.name,
        description: portfolio.description,
        companyId: portfolio.companyId,
        riskLevel: portfolio.riskLevel,
        createdAt: portfolio.createdAt,
        updatedAt: portfolio.updatedAt,
        details: resultDetails.map((d) => this.mapDetailToResult(d)),
      };
    });
  }

  async softDeleteTemplate(id: string): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      const portfolioRepo = manager.getRepository(PortfolioEntity);
      const detailRepo = manager.getRepository(PortfolioDetailEntity);

      // Soft delete details
      await detailRepo.softDelete({ portfolioId: id });

      // Soft delete portfolio
      await portfolioRepo.softDelete(id);
    });
  }

  async templateExists(id: string): Promise<boolean> {
    const count = await this.portfolioRepository
      .createQueryBuilder('portfolio')
      .where('portfolio.id = :id', { id })
      .andWhere('portfolio.createdBy IS NULL')
      .andWhere('portfolio.userId IS NULL')
      .andWhere('portfolio.deletedAt IS NULL')
      .getCount();

    return count > 0;
  }

  async copyTemplate(
    sourceId: string,
    name: string,
    description?: string,
  ): Promise<PortfolioTemplateWithDetails> {
    // Fetch source template
    const source = await this.findTemplateById(sourceId);
    if (!source) {
      throw new Error(`Source template ${sourceId} not found`);
    }

    // Create new template with copied data
    return this.createTemplate({
      name,
      description: description ?? source.description ?? undefined,
      companyId: source.companyId,
      riskLevel: source.riskLevel,
      details: source.details.map((d) => ({
        lineId: d.lineId,
        name: d.name ?? undefined,
        instrumentId: d.instrumentId ?? undefined,
        assetClass: d.assetClass ?? undefined,
        market: d.market ?? undefined,
        weightage: d.weightage ? d.weightage.times(100).toNumber() : 0, // Convert back to %
      })),
    });
  }

  private mapDetailToResult(
    detail: PortfolioDetailEntity,
  ): TemplateDetailResult {
    return {
      id: detail.id,
      lineId: detail.lineId,
      name: detail.name,
      instrumentId: detail.instrumentId,
      assetClass: detail.assetClass,
      market: detail.market,
      weightage: detail.weightage,
      instrument: detail.instrument
        ? {
            id: detail.instrument.id,
            shortName: detail.instrument.shortName,
            name: detail.instrument.name,
            ticker: detail.instrument.ticker,
            isin: detail.instrument.isin,
          }
        : undefined,
    };
  }
}
