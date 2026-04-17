import { Inject, Injectable } from '@nestjs/common';
import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { AccountRequestStatus } from '@persistence/entities/enums';
import { WITHDRAW_REQUEST_REPOSITORY } from '@shared/constants/injection-tokens';
import { WithdrawRequestNotFoundError } from '@core/domain/withdraw-request/errors';
import { WithdrawValidationService } from '@core/domain/withdraw-request/services';
import { formatUserName } from '@core/application/shared/utils/format-user-name.util';
import { GetWithdrawRequestQuery } from './get-withdraw-request.query';
import { GetWithdrawRequestResult } from './get-withdraw-request.result';
import type { WithdrawRequestRepositoryPort } from '../../ports/withdraw-request-repository.port';

@Injectable()
@QueryHandler(GetWithdrawRequestQuery)
export class GetWithdrawRequestHandler
  implements IQueryHandler<GetWithdrawRequestQuery, GetWithdrawRequestResult>
{
  constructor(
    @Inject(WITHDRAW_REQUEST_REPOSITORY)
    private readonly repository: WithdrawRequestRepositoryPort,
  ) {}

  async execute(
    query: GetWithdrawRequestQuery,
  ): Promise<GetWithdrawRequestResult> {
    const request = await this.repository.findById(query.requestId);
    if (!request) {
      throw new WithdrawRequestNotFoundError(query.requestId);
    }

    return this.mapToResult(request);
  }

  private mapToResult(request: any): GetWithdrawRequestResult {
    const status = request.status as AccountRequestStatus;

    return new GetWithdrawRequestResult(
      request.id,
      request.accountId,
      request.requesterId ?? '',
      formatUserName(request.requester),
      request.requestType,
      request.requestDate,
      status,
      WithdrawValidationService.getStatusDisplayName(status),
      request.amount?.toString(),
      request.currency ?? undefined,
      request.details ?? undefined,
      request.approverId ?? undefined,
      formatUserName(request.approver),
      request.approvedAt ?? undefined,
      request.rejectionReason ?? undefined,
      request.processedAt ?? undefined,
      request.expiresAt ?? undefined,
      request.createdAt,
      request.updatedAt ?? undefined,
    );
  }
}
