import { Injectable } from '@nestjs/common';
import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { GetClientAccountsQuery } from './get-client-accounts.query';
import {
  GetClientAccountsResult,
  ClientAccountItem,
} from './get-client-accounts.result';
import { ClientAccountEntity } from '@persistence/entities/account/client-account.entity';
import { ClientEntity } from '@persistence/entities/account/client.entity';
import { QuestionSubmissionEntity } from '@persistence/entities/questionnaire/question-submission.entity';
import { AccountRequestEntity } from '@persistence/entities/account/account-request.entity';
import {
  AccountRequestType,
  AccountRequestStatus,
} from '@persistence/entities/enums/account-request.enum';
import { ScoringService } from '@core/domain/questionnaire/services/scoring.service';

const RISK_PROFILE_GOAL = 'RISK_PROFILE';

@Injectable()
@QueryHandler(GetClientAccountsQuery)
export class GetClientAccountsHandler
  implements IQueryHandler<GetClientAccountsQuery, GetClientAccountsResult>
{
  constructor(
    @InjectRepository(ClientAccountEntity)
    private readonly clientAccountRepo: Repository<ClientAccountEntity>,
    @InjectRepository(ClientEntity)
    private readonly clientRepo: Repository<ClientEntity>,
    @InjectRepository(QuestionSubmissionEntity)
    private readonly submissionRepo: Repository<QuestionSubmissionEntity>,
    @InjectRepository(AccountRequestEntity)
    private readonly accountRequestRepo: Repository<AccountRequestEntity>,
  ) {}

  async execute(
    query: GetClientAccountsQuery,
  ): Promise<GetClientAccountsResult> {
    // Resolve clientId: accept either user ID (USR-xxx) or client ID (CLI-xxx)
    let resolvedClientId = query.clientId;
    if (query.clientId.startsWith('USR-')) {
      const client = await this.clientRepo.findOne({
        where: { userId: query.clientId },
      });
      if (client) {
        resolvedClientId = client.id;
      }
    }

    // 1. Find all accounts linked to this client (via client_accounts join table)
    const clientAccounts = await this.clientAccountRepo.find({
      where: { clientId: resolvedClientId },
      relations: ['account'],
      order: { priority: 'ASC' },
    });

    const items: ClientAccountItem[] = [];

    for (const ca of clientAccounts) {
      const account = ca.account;
      if (!account) continue;

      // 2. Find latest RISK_PROFILE submission for this account
      const submission = await this.submissionRepo.findOne({
        where: {
          accountId: account.id,
          questionGoal: RISK_PROFILE_GOAL,
        },
        relations: ['portfolio', 'answers', 'answers.question'],
        order: { answerDate: 'DESC' },
      });

      // 3. Build portfolio info
      let portfolio: ClientAccountItem['portfolio'] = null;
      if (submission?.portfolio) {
        portfolio = {
          id: submission.portfolio.id,
          name: submission.portfolio.name,
          riskLevel: submission.portfolio.riskLevel,
        };
      }

      // 4. Build risk profile info from scoring
      let riskProfile: ClientAccountItem['riskProfile'] = null;
      if (submission?.answers && submission.answers.length > 0) {
        const scoringAnswers = submission.answers.map((a) => ({
          questionId: a.questionId,
          value: a.answer,
        }));
        const scoringQuestions = submission.answers
          .filter((a) => a.question)
          .map((a) => ({
            id: a.questionId,
            isConfirmation: false,
            answerOptions: a.question?.answerOptions?.map((opt) => ({
              value: opt.value,
              score: opt.score,
            })),
          }));

        if (scoringQuestions.length > 0) {
          const result = ScoringService.calculateRiskProfile(
            scoringAnswers,
            scoringQuestions,
          );
          riskProfile = {
            submissionId: submission.id,
            riskProfileType: result.type,
            score: result.score,
            isOverridden: submission.userOverride,
          };
        }
      }

      // 5. Check for pending portfolio change requests on this account
      const pendingCount = await this.accountRequestRepo.count({
        where: {
          accountId: account.id,
          requestType: AccountRequestType.PORTFOLIO_CHANGE,
          status: AccountRequestStatus.PENDING_USER_CONFIRMATION,
        },
      });

      items.push({
        accountId: account.id,
        accountName: account.name,
        portfolio,
        riskProfile,
        hasPendingRequest: pendingCount > 0,
      });
    }

    return new GetClientAccountsResult(items);
  }
}
