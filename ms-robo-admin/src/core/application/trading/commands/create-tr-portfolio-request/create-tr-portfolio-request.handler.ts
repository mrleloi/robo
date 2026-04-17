import { Inject, Injectable } from '@nestjs/common';
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { CreateTrPortfolioRequestCommand } from './create-tr-portfolio-request.command';
import { CreateTrPortfolioRequestResult } from './create-tr-portfolio-request.result';
import { TrCodeAccountRepository } from '@persistence/repositories/abstracts/tr-code-account.repository';
import { AgentRepository } from '@persistence/repositories/abstracts/organization.repository';
import { PortfolioRequestRepositoryPort } from '@core/application/portfolio-request/ports';
import {
  TR_CODE_ACCOUNT_REPOSITORY,
  AGENT_REPOSITORY,
  PORTFOLIO_REQUEST_REPOSITORY,
} from '@shared/constants/injection-tokens';
import {
  AccountRequestStatus,
  AccountRequestType,
} from '@persistence/entities/enums';
import {
  TrAgentNotFoundError,
  TrAccountAccessDeniedError,
  TrPendingRequestExistsError,
} from '@core/domain/trading/errors';

@Injectable()
@CommandHandler(CreateTrPortfolioRequestCommand)
export class CreateTrPortfolioRequestHandler
  implements
    ICommandHandler<
      CreateTrPortfolioRequestCommand,
      CreateTrPortfolioRequestResult
    >
{
  constructor(
    @Inject(TR_CODE_ACCOUNT_REPOSITORY)
    private readonly trCodeAccountRepo: TrCodeAccountRepository,
    @Inject(AGENT_REPOSITORY)
    private readonly agentRepo: AgentRepository,
    @Inject(PORTFOLIO_REQUEST_REPOSITORY)
    private readonly portfolioRequestRepo: PortfolioRequestRepositoryPort,
  ) {}

  async execute(
    command: CreateTrPortfolioRequestCommand,
  ): Promise<CreateTrPortfolioRequestResult> {
    // 1. Find the agent linked to the authenticated user
    const agent = await this.agentRepo.findByUser(command.userId);
    if (!agent) {
      throw new TrAgentNotFoundError(command.userId);
    }

    // 2. Verify account is managed by one of the TR's codes
    const managedAccounts = await this.trCodeAccountRepo.findAccountsByAgentId(
      agent.id,
    );
    const accountIds = managedAccounts.map((a) => a.id);
    if (!accountIds.includes(command.accountId)) {
      throw new TrAccountAccessDeniedError(command.accountId);
    }

    // 3. Check no pending request exists
    const hasPending = await this.portfolioRequestRepo.hasPendingRequest(
      command.accountId,
    );
    if (hasPending) {
      throw new TrPendingRequestExistsError(command.accountId);
    }

    // 4. Create the portfolio request in PENDING_USER_CONFIRMATION
    const request = await this.portfolioRequestRepo.create({
      accountId: command.accountId,
      requesterId: command.userId,
      requestType: AccountRequestType.PORTFOLIO_CHANGE,
      requestDate: new Date(),
      status: AccountRequestStatus.PENDING_USER_CONFIRMATION,
      details: {
        requestType: 'change',
        initiatedBy: 'admin',
        submissionId: '',
        currentPortfolioId: null,
        currentRiskLevel: null,
        suggestedPortfolioId: command.suggestedPortfolioId,
        suggestedRiskLevel: '',
        riskProfile: {
          type: '',
          score: 0,
          isOverridden: false,
        },
        reason: command.reason,
      },
      createdBy: command.createdBy ?? command.userId,
      createdIp: command.createdIp,
    });

    return new CreateTrPortfolioRequestResult(request);
  }
}
