import { Inject, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository } from 'typeorm';
import { GoalEntity } from '@persistence/entities/portfolio/goal.entity';
import { updateAndReload } from '../shared/update-and-reload.utils';
import {
  GoalPort,
  CreateGoalData,
  UpdateGoalData,
} from '@core/application/portfolio-request/ports';
import { IdGeneratorPort } from '@core/application/shared/ports/id-generator.port';
import { ID_GENERATOR } from '@shared/constants/injection-tokens';
import { EntityTypes } from '@core/domain/shared/entity-types';
import { Decimal } from 'decimal.js';

@Injectable()
export class GoalRelationalRepository implements GoalPort {
  constructor(
    @InjectRepository(GoalEntity)
    private readonly repository: Repository<GoalEntity>,
    @Inject(ID_GENERATOR)
    private readonly idGenerator: IdGeneratorPort,
  ) {}

  async findById(id: string): Promise<GoalEntity | null> {
    return this.repository.findOne({
      where: { id, deletedAt: IsNull() },
      relations: ['portfolio'],
    });
  }

  async findByPortfolioId(portfolioId: string): Promise<GoalEntity | null> {
    return this.repository.findOne({
      where: { portfolioId, deletedAt: IsNull() },
    });
  }

  async create(data: CreateGoalData): Promise<GoalEntity> {
    const id = await this.idGenerator.generate(EntityTypes.GOAL);

    const entity = this.repository.create({
      id,
      portfolioId: data.portfolioId,
      name: data.name,
      investmentPurpose: data.investmentPurpose,
      targetAmount: data.targetAmount,
      targetYear: data.targetYear,
      currentValue: new Decimal(0),
      topUpAmount: data.topUpAmount ?? new Decimal(0),
      annualContribution: data.annualContribution ?? new Decimal(0),
      contributionUntilYear: data.contributionUntilYear ?? null,
      withdrawalMethod: data.withdrawalMethod,
      withdrawalPeriodYears: data.withdrawalPeriodYears ?? null,
      createdBy: data.createdBy,
      createdIp: data.createdIp ?? '127.0.0.1',
    });

    return this.repository.save(entity);
  }

  async update(id: string, data: UpdateGoalData): Promise<GoalEntity> {
    return updateAndReload(this.repository, id, data, 'Goal');
  }

  async softDelete(id: string): Promise<void> {
    await this.repository.softDelete(id);
  }
}
