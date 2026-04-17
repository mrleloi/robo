import { Inject, Injectable } from '@nestjs/common';
import { PinoLogger } from 'nestjs-pino';
import { AccountEntity, EntityStatus } from '@persistence/entities';
import {
  AccountRepository,
  AccountGroupRepository,
  ClientRepository,
  ClientAccountRepository,
} from '@persistence/repositories/abstracts/account.repository';
import {
  AgentRepository,
  BranchRepository,
} from '@persistence/repositories/abstracts/organization.repository';
import { RoleRepository } from '@persistence/repositories/abstracts/role.repository';
import { RiskLevel } from '@persistence/entities/enums/holdings.enum';
import { UserRepositoryPort } from '@core/application/identity/ports/user-repository.port';
import { IdGeneratorPort } from '@core/application/shared/ports/id-generator.port';
import { PortfolioPort } from '@core/application/portfolio-request/ports/portfolio.port';
import { PortfolioDetailPort } from '@core/application/portfolio-request/ports/portfolio-detail.port';
import {
  ACCOUNT_REPOSITORY,
  AGENT_REPOSITORY,
  BRANCH_REPOSITORY,
  USER_REPOSITORY,
  CLIENT_REPOSITORY,
  ID_GENERATOR,
  PORTFOLIO_REPOSITORY,
  PORTFOLIO_DETAIL_REPOSITORY,
} from '@shared/constants/injection-tokens';
import {
  UserNotFoundError,
  NoBranchForCompanyError,
} from '@core/domain/identity/errors/identity.errors';
import {
  NoAgentForCompanyError,
  NoDefaultAccountGroupError,
} from '@core/domain/questionnaire/errors';
import { EntityTypes } from '@core/domain/shared/entity-types';
import { UserRegistrationService } from '@core/domain/identity/services/user-registration.service';

@Injectable()
export class PortfolioAccountService {
  constructor(
    @Inject(ACCOUNT_REPOSITORY)
    private readonly accountRepository: AccountRepository,
    @Inject(AGENT_REPOSITORY)
    private readonly agentRepository: AgentRepository,
    @Inject(BRANCH_REPOSITORY)
    private readonly branchRepository: BranchRepository,
    @Inject(USER_REPOSITORY)
    private readonly userRepository: UserRepositoryPort,
    @Inject(CLIENT_REPOSITORY)
    private readonly clientRepository: ClientRepository,
    @Inject(ID_GENERATOR)
    private readonly idGenerator: IdGeneratorPort,
    @Inject(PORTFOLIO_REPOSITORY)
    private readonly portfolioRepository: PortfolioPort,
    @Inject(PORTFOLIO_DETAIL_REPOSITORY)
    private readonly portfolioDetailRepository: PortfolioDetailPort,
    private readonly accountGroupRepository: AccountGroupRepository,
    private readonly clientAccountRepository: ClientAccountRepository,
    private readonly roleRepository: RoleRepository,
    private readonly logger: PinoLogger,
  ) {
    this.logger.setContext(PortfolioAccountService.name);
  }

  async createAccountForPortfolio(userId: string): Promise<AccountEntity> {
    const userWithRelations =
      await this.userRepository.findByIdWithRelations(userId);
    if (!userWithRelations) {
      throw new UserNotFoundError(userId);
    }

    const role = await this.roleRepository.findById(
      userWithRelations.user.roleId,
    );
    if (!role) {
      throw new Error(`Role ${userWithRelations.user.roleId} not found`);
    }

    const accountGroup = await this.accountGroupRepository.findDefault();
    if (!accountGroup) {
      throw new NoDefaultAccountGroupError();
    }

    let agentId: string;
    if (UserRegistrationService.isAgentUserType(role.userType)) {
      if (!userWithRelations.agent?.id) {
        throw new Error(`User ${userId} has no agent assigned`);
      }
      agentId = userWithRelations.agent.id;
    } else {
      const defaultAgent = await this.getDefaultAgentForCompany(
        userWithRelations.user.companyId,
      );
      agentId = defaultAgent.id;
    }

    const accountId = await this.idGenerator.generate(EntityTypes.ACCOUNT);

    const accountName = UserRegistrationService.generateEntityNames({
      firstName: userWithRelations.user.firstName ?? undefined,
      lastName: userWithRelations.user.lastName ?? undefined,
      username: userWithRelations.user.username,
    }).accountName;

    const account = await this.accountRepository.create({
      id: accountId,
      agentId,
      name: accountName,
      accountGroupId: accountGroup.id,
      status: EntityStatus.ACTIVE,
    });

    if (UserRegistrationService.isClientUserType(role.userType)) {
      const client = await this.clientRepository.findByUser(userId);
      if (client) {
        const clientAccountId = await this.idGenerator.generate(
          EntityTypes.CLIENT_ACCOUNT,
        );
        await this.clientAccountRepository.create({
          id: clientAccountId,
          clientId: client.id,
          accountId: account.id,
          approveMode: 'Single',
          priority: 1,
        });
      }
    }

    return account;
  }

  async getDefaultAgentForCompany(companyId: string) {
    const branches = await this.branchRepository.findByCompany(companyId);
    if (branches.length === 0) {
      throw new NoBranchForCompanyError(companyId);
    }

    const agents = await this.agentRepository.findByBranch(branches[0].id);
    if (agents.length === 0) {
      throw new NoAgentForCompanyError(companyId);
    }

    return agents[0];
  }

  async copyPortfolioDetailsFromModel(
    portfolioId: string,
    companyId: string,
    riskLevel: RiskLevel,
    userId: string,
  ): Promise<void> {
    const modelPortfolio =
      await this.portfolioRepository.findModelPortfolioByCompanyAndRiskLevel(
        companyId,
        riskLevel,
      );

    if (!modelPortfolio) {
      this.logger.warn(
        { companyId, riskLevel, portfolioId },
        'No model portfolio found for company and risk level. User portfolio will have no details.',
      );
      return;
    }

    if (!modelPortfolio.details || modelPortfolio.details.length === 0) {
      this.logger.warn(
        { companyId, riskLevel, modelPortfolioId: modelPortfolio.id },
        'Model portfolio exists but has no details. User portfolio will have no details.',
      );
      return;
    }

    await this.portfolioDetailRepository.bulkCreate({
      portfolioId,
      details: modelPortfolio.details.map((detail) => ({
        lineId: detail.lineId,
        name: detail.name ?? undefined,
        instrumentId: detail.instrumentId ?? undefined,
        assetClass: detail.assetClass ?? undefined,
        market: detail.market ?? undefined,
        weightage: detail.weightage ?? undefined,
      })),
      createdBy: userId,
    });

    this.logger.info(
      {
        portfolioId,
        modelPortfolioId: modelPortfolio.id,
        detailsCount: modelPortfolio.details.length,
      },
      'Portfolio details copied from model portfolio',
    );
  }
}
