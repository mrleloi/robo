import { Inject, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { IsNull, Repository } from 'typeorm';
import {
  applyAuditFields,
  updateAndReload,
} from '@shared/utils/repository.utils';
import { GoalEntity } from '@persistence/entities/portfolio/goal.entity';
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
    const updateFields: Partial<GoalEntity> = {};

    if (data.name !== undefined) {
      updateFields.name = data.name;
    }
    if (data.investmentPurpose !== undefined) {
      updateFields.investmentPurpose = data.investmentPurpose;
    }
    if (data.targetAmount !== undefined) {
      updateFields.targetAmount = data.targetAmount;
    }
    if (data.targetYear !== undefined) {
      updateFields.targetYear = data.targetYear;
    }
    if (data.currentValue !== undefined) {
      updateFields.currentValue = data.currentValue;
    }
    if (data.topUpAmount !== undefined) {
      updateFields.topUpAmount = data.topUpAmount;
    }
    if (data.annualContribution !== undefined) {
      updateFields.annualContribution = data.annualContribution;
    }
    if (data.contributionUntilYear !== undefined) {
      updateFields.contributionUntilYear = data.contributionUntilYear;
    }
    if (data.withdrawalMethod !== undefined) {
      updateFields.withdrawalMethod = data.withdrawalMethod;
    }
    if (data.withdrawalPeriodYears !== undefined) {
      updateFields.withdrawalPeriodYears = data.withdrawalPeriodYears;
    }
    applyAuditFields(updateFields, data);

    return updateAndReload(this.repository, id, updateFields, 'Goal');
  }

  async softDelete(id: string): Promise<void> {
    await this.repository.softDelete(id);
  }
}
