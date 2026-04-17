import { Inject, Injectable } from '@nestjs/common';
import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { GetTrCodesQuery } from './get-tr-codes.query';
import { TrCodeWithAccountCount } from './get-tr-codes.result';
import { TrCodeRepository } from '@persistence/repositories/abstracts/tr-code.repository';
import { AgentRepository } from '@persistence/repositories/abstracts/organization.repository';
import {
  TR_CODE_REPOSITORY,
  AGENT_REPOSITORY,
} from '@shared/constants/injection-tokens';
import { TrAgentNotFoundError } from '@core/domain/trading/errors';

@Injectable()
@QueryHandler(GetTrCodesQuery)
export class GetTrCodesHandler
  implements IQueryHandler<GetTrCodesQuery, TrCodeWithAccountCount[]>
{
  constructor(
    @Inject(TR_CODE_REPOSITORY)
    private readonly trCodeRepo: TrCodeRepository,
    @Inject(AGENT_REPOSITORY)
    private readonly agentRepo: AgentRepository,
  ) {}

  async execute(query: GetTrCodesQuery): Promise<TrCodeWithAccountCount[]> {
    const agent = await this.agentRepo.findByUser(query.userId);
    if (!agent) {
      throw new TrAgentNotFoundError(query.userId);
    }

    const trCodes = await this.trCodeRepo.findByAgentId(agent.id);

    return trCodes.map((tc) => ({
      id: tc.id,
      code: tc.code,
      name: tc.name,
      status: tc.status,
      accountCount: tc.trCodeAccounts?.length ?? 0,
    }));
  }
}
