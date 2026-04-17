import { Inject, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PortfolioDetailEntity } from '@persistence/entities/portfolio/portfolio-detail.entity';
import {
  PortfolioDetailPort,
  CreatePortfolioDetailData,
  BulkCreatePortfolioDetailData,
} from '@core/application/portfolio-request/ports';
import { IdGeneratorPort } from '@core/application/shared/ports/id-generator.port';
import { ID_GENERATOR } from '@shared/constants/injection-tokens';
import { EntityTypes } from '@core/domain/shared/entity-types';

@Injectable()
export class PortfolioDetailRelationalRepository
  implements PortfolioDetailPort
{
  constructor(
    @InjectRepository(PortfolioDetailEntity)
    private readonly repository: Repository<PortfolioDetailEntity>,
    @Inject(ID_GENERATOR)
    private readonly idGenerator: IdGeneratorPort,
  ) {}

  async findByPortfolioId(
    portfolioId: string,
  ): Promise<PortfolioDetailEntity[]> {
    return this.repository.find({
      where: { portfolioId },
      relations: ['instrument'],
      order: { lineId: 'ASC' },
    });
  }

  async create(
    data: CreatePortfolioDetailData,
  ): Promise<PortfolioDetailEntity> {
    const id = await this.idGenerator.generate(EntityTypes.PORTFOLIO_DETAIL);

    const entity = this.repository.create({
      id,
      portfolioId: data.portfolioId,
      lineId: data.lineId,
      name: data.name ?? null,
      instrumentId: data.instrumentId ?? null,
      assetClass: data.assetClass ?? null,
      market: data.market ?? null,
      weightage: data.weightage ?? null,
      createdBy: data.createdBy,
      createdIp: data.createdIp ?? '127.0.0.1',
    });

    return this.repository.save(entity);
  }

  async bulkCreate(
    data: BulkCreatePortfolioDetailData,
  ): Promise<PortfolioDetailEntity[]> {
    const entities: PortfolioDetailEntity[] = [];

    for (const detail of data.details) {
      const id = await this.idGenerator.generate(EntityTypes.PORTFOLIO_DETAIL);

      const entity = this.repository.create({
        id,
        portfolioId: data.portfolioId,
        lineId: detail.lineId,
        name: detail.name ?? null,
        instrumentId: detail.instrumentId ?? null,
        assetClass: detail.assetClass ?? null,
        market: detail.market ?? null,
        weightage: detail.weightage ?? null,
        createdBy: data.createdBy,
        createdIp: data.createdIp ?? '127.0.0.1',
      });

      entities.push(entity);
    }

    return this.repository.save(entities);
  }

  async deleteByPortfolioId(portfolioId: string): Promise<void> {
    await this.repository.delete({ portfolioId });
  }
}
