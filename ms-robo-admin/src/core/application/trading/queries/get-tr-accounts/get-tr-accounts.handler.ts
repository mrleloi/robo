import { Inject, Injectable } from '@nestjs/common';
import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { GetTrAccountsQuery } from './get-tr-accounts.query';
import { TrCodeAccountRepository } from '@persistence/repositories/abstracts/tr-code-account.repository';
import { AgentRepository } from '@persistence/repositories/abstracts/organization.repository';
import { AccountEntity } from '@persistence/entities/account/account.entity';
import {
  TR_CODE_ACCOUNT_REPOSITORY,
  AGENT_REPOSITORY,
} from '@shared/constants/injection-tokens';
import { TrAgentNotFoundError } from '@core/domain/trading/errors';

@Injectable()
@QueryHandler(GetTrAccountsQuery)
export class GetTrAccountsHandler
  implements IQueryHandler<GetTrAccountsQuery, AccountEntity[]>
{
  constructor(
    @Inject(TR_CODE_ACCOUNT_REPOSITORY)
    private readonly trCodeAccountRepo: TrCodeAccountRepository,
    @Inject(AGENT_REPOSITORY)
    private readonly agentRepo: AgentRepository,
  ) {}

  async execute(query: GetTrAccountsQuery): Promise<AccountEntity[]> {
    // Find the agent linked to the authenticated user
    const agent = await this.agentRepo.findByUser(query.userId);
    if (!agent) {
      throw new TrAgentNotFoundError(query.userId);
    }

    // Get all accounts accessible via TR codes
    return this.trCodeAccountRepo.findAccountsByAgentId(agent.id);
  }
}
