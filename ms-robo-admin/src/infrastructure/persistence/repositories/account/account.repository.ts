import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AccountEntity, EntityStatus } from '@persistence/entities';
import {
  AccountRepository,
  AccountWithPortfolioData,
} from '../abstracts/account.repository';

@Injectable()
export class AccountRelationalRepository implements AccountRepository {
  constructor(
    @InjectRepository(AccountEntity)
    private readonly repository: Repository<AccountEntity>,
  ) {}

  async findById(id: string): Promise<AccountEntity | null> {
    return this.repository.findOne({
      where: { id },
      relations: ['agent', 'accountGroup'],
    });
  }

  async findByName(name: string): Promise<AccountEntity | null> {
    return this.repository.findOne({
      where: { name },
    });
  }

  async findByAgent(agentId: string): Promise<AccountEntity[]> {
    return this.repository.find({
      where: { agentId },
      order: { name: 'ASC' },
    });
  }

  async findByStatus(status: EntityStatus): Promise<AccountEntity[]> {
    return this.repository.find({
      where: { status },
      order: { name: 'ASC' },
    });
  }

  async findDefaultByUserId(userId: string): Promise<AccountEntity | null> {
    return this.repository
      .createQueryBuilder('account')
      .innerJoin('client_accounts', 'ca', 'ca.account_id = account.id')
      .innerJoin('clients', 'c', 'c.id = ca.client_id')
      .where('c.user_id = :userId', { userId })
      .orderBy('ca.priority', 'ASC')
      .getOne();
  }

  async isOwnedByUser(accountId: string, userId: string): Promise<boolean> {
    const count = await this.repository
      .createQueryBuilder('account')
      .innerJoin('client_accounts', 'ca', 'ca.account_id = account.id')
      .innerJoin('clients', 'c', 'c.id = ca.client_id')
      .where('account.id = :accountId', { accountId })
      .andWhere('c.user_id = :userId', { userId })
      .getCount();
    return count > 0;
  }

  async findAll(options?: {
    skip?: number;
    take?: number;
  }): Promise<AccountEntity[]> {
    return this.repository.find({
      relations: ['agent', 'accountGroup'],
      order: { name: 'ASC' },
      skip: options?.skip,
      take: options?.take,
    });
  }

  async create(data: Partial<AccountEntity>): Promise<AccountEntity> {
    const entity = this.repository.create(data);
    return this.repository.save(entity);
  }

  async update(
    id: string,
    data: Partial<AccountEntity>,
  ): Promise<AccountEntity> {
    await this.repository.update(id, data);
    const updated = await this.findById(id);
    if (!updated) {
      throw new Error(`Account ${id} not found after update`);
    }
    return updated;
  }

  async softDelete(id: string): Promise<void> {
    await this.repository.softDelete(id);
  }

  async findByUserIdWithPortfolios(
    userId: string,
  ): Promise<AccountWithPortfolioData[]> {
    const results = await this.repository
      .createQueryBuilder('account')
      .innerJoin('client_accounts', 'ca', 'ca.account_id = account.id')
      .innerJoin('clients', 'c', 'c.id = ca.client_id')
      .leftJoin(
        'question_submissions',
        'qs',
        'qs.account_id = account.id AND qs.portfolio_id IS NOT NULL',
      )
      .leftJoin('portfolios', 'p', 'p.id = qs.portfolio_id')
      .select([
        'account.id AS "accountId"',
        'account.name AS "accountName"',
        'account.status AS "accountStatus"',
        'p.id AS "portfolioId"',
        'p.name AS "portfolioName"',
        'p.risk_level AS "portfolioRiskLevel"',
      ])
      .where('c.user_id = :userId', { userId })
      .andWhere('account.status = :status', { status: EntityStatus.ACTIVE })
      .orderBy('ca.priority', 'ASC')
      .getRawMany();

    // Group by account (an account may have multiple submissions)
    const accountMap = new Map<string, AccountWithPortfolioData>();

    for (const row of results) {
      if (!accountMap.has(row.accountId)) {
        accountMap.set(row.accountId, {
          id: row.accountId,
          name: row.accountName,
          status: row.accountStatus,
          portfolio: row.portfolioId
            ? {
                id: row.portfolioId,
                name: row.portfolioName,
                riskLevel: row.portfolioRiskLevel,
              }
            : null,
        });
      }
    }

    return Array.from(accountMap.values());
  }
}
