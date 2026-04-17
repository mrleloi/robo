import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AccountEntity, EntityStatus } from '@persistence/entities';
import {
  AccountRepository,
  AccountWithPortfolioData,
} from '../abstracts/account.repository';
import {
  createEntity,
  updateAndReloadEntity,
} from '../shared/base-repository.utils';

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
    return createEntity(this.repository, data);
  }

  async update(
    id: string,
    data: Partial<AccountEntity>,
  ): Promise<AccountEntity> {
    return updateAndReloadEntity(
      this.repository,
      id,
      data,
      (id) => this.findById(id),
      'Account',
    );
  }

  async softDelete(id: string): Promise<void> {
    await this.repository.softDelete(id);
  }

  async findByUserIdWithPortfolios(
    userId: string,
  ): Promise<AccountWithPortfolioData[]> {
    // Portfolio-centric: get all user portfolios, pair each with its account.
    // Handles both questionnaire-created (linked via question_submissions)
    // and strategy-change-created portfolios (matched by creation time).

    // Step 1: Get all user accounts
    const accounts = await this.repository
      .createQueryBuilder('account')
      .innerJoin('client_accounts', 'ca', 'ca.account_id = account.id')
      .innerJoin('clients', 'c', 'c.id = ca.client_id')
      .select([
        'account.id AS "id"',
        'account.name AS "name"',
        'account.status AS "status"',
        'account.created_at AS "createdAt"',
      ])
      .where('c.user_id = :userId', { userId })
      .andWhere('account.status = :status', { status: EntityStatus.ACTIVE })
      .andWhere('account.deleted_at IS NULL')
      .orderBy('account.created_at', 'ASC')
      .getRawMany();

    // Step 2: Get all user portfolios
    const portfolios = await this.repository.manager
      .createQueryBuilder()
      .select([
        'p.id AS "id"',
        'p.name AS "name"',
        'p.risk_level AS "riskLevel"',
        'p.created_at AS "createdAt"',
      ])
      .from('portfolios', 'p')
      .leftJoin(
        'question_submissions',
        'qs',
        "qs.portfolio_id = p.id AND qs.portfolio_id IS NOT NULL AND qs.portfolio_id != ''",
      )
      .where('(qs.user_id = :userId OR p.created_by = :userId)', { userId })
      .andWhere('p.deleted_at IS NULL')
      .orderBy('p.created_at', 'ASC')
      .getRawMany();

    if (portfolios.length === 0) {
      // No portfolios — return accounts without portfolio data
      return accounts.map((a) => ({
        id: a.id,
        name: a.name,
        status: a.status,
        portfolio: null,
      }));
    }

    // Step 3: Get submission-based links (account ↔ portfolio)
    const submissionLinks = await this.repository.manager
      .createQueryBuilder()
      .select([
        'qs.account_id AS "accountId"',
        'qs.portfolio_id AS "portfolioId"',
      ])
      .from('question_submissions', 'qs')
      .where('qs.user_id = :userId', { userId })
      .andWhere("qs.portfolio_id IS NOT NULL AND qs.portfolio_id != ''")
      .getRawMany();

    // Step 4: Map portfolio → account
    const portfolioToAccount = this.matchPortfoliosToAccounts(
      portfolios,
      accounts,
      submissionLinks,
    );

    // Step 5: One entry per portfolio
    const accountMap = new Map(accounts.map((a) => [a.id, a]));

    return portfolios.map((p) => {
      const accountId = portfolioToAccount.get(p.id);
      const account = accountId ? accountMap.get(accountId) : null;

      return {
        id: account?.id ?? p.id,
        name: account?.name ?? p.name,
        status: (account?.status ?? EntityStatus.ACTIVE) as EntityStatus,
        portfolio: {
          id: p.id,
          name: p.name,
          riskLevel: p.riskLevel,
        },
      };
    });
  }

  private matchPortfoliosToAccounts(
    portfolios: Array<{ id: string; createdAt: string | Date }>,
    accounts: Array<{ id: string; createdAt: string | Date }>,
    submissionLinks: Array<{ accountId: string; portfolioId: string }>,
  ): Map<string, string> {
    const portfolioToAccount = new Map<string, string>();
    const usedAccountIds = new Set<string>();

    for (const link of submissionLinks) {
      portfolioToAccount.set(link.portfolioId, link.accountId);
      usedAccountIds.add(link.accountId);
    }

    // For unlinked portfolios, match by creation time proximity (< 10s)
    const unmatchedAccounts = accounts.filter((a) => !usedAccountIds.has(a.id));

    for (const portfolio of portfolios) {
      if (portfolioToAccount.has(portfolio.id)) continue;

      const match = this.findClosestAccountByTime(portfolio, unmatchedAccounts);
      if (!match) continue;

      portfolioToAccount.set(portfolio.id, match.id);
      usedAccountIds.add(match.id);
      const idx = unmatchedAccounts.indexOf(match);
      if (idx !== -1) unmatchedAccounts.splice(idx, 1);
    }

    return portfolioToAccount;
  }

  private findClosestAccountByTime(
    portfolio: { createdAt: string | Date },
    candidates: Array<{ id: string; createdAt: string | Date }>,
  ): (typeof candidates)[0] | null {
    let bestMatch: (typeof candidates)[0] | null = null;
    let bestDiff = Infinity;

    for (const acc of candidates) {
      const diff = Math.abs(
        new Date(portfolio.createdAt).getTime() -
          new Date(acc.createdAt).getTime(),
      );
      if (diff < bestDiff) {
        bestDiff = diff;
        bestMatch = acc;
      }
    }

    return bestMatch && bestDiff < 10000 ? bestMatch : null;
  }
}
