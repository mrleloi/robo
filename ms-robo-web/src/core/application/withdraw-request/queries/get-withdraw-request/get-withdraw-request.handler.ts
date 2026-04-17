import { Inject, Injectable } from '@nestjs/common';
import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { AccountRequestStatus } from '@persistence/entities/enums';
import { WITHDRAW_REQUEST_REPOSITORY } from '@shared/constants/injection-tokens';
import { formatPersonName } from '@shared/utils';
import { WithdrawRequestNotFoundError } from '@core/domain/withdraw-request/errors';
import { WithdrawValidationService } from '@core/domain/withdraw-request/services';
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

  private mapToResult(
    request: Awaited<ReturnType<WithdrawRequestRepositoryPort['findById']>> &
      object,
  ): GetWithdrawRequestResult {
    const status = request.status as AccountRequestStatus;

    return new GetWithdrawRequestResult({
      id: request.id,
      accountId: request.accountId,
      requesterId: request.requesterId ?? '',
      requesterName: formatPersonName(
        request.requester?.firstName,
        request.requester?.lastName,
      ),
      requestType: request.requestType as any,
      requestDate: request.requestDate,
      status,
      statusDisplayName: WithdrawValidationService.getStatusDisplayName(status),
      amount: request.amount?.toString(),
      currency: request.currency ?? undefined,
      details: request.details ?? undefined,
      approverId: request.approverId ?? undefined,
      approverName: formatPersonName(
        request.approver?.firstName,
        request.approver?.lastName,
      ),
      approvedAt: request.approvedAt ?? undefined,
      rejectionReason: request.rejectionReason ?? undefined,
      processedAt: request.processedAt ?? undefined,
      expiresAt: request.expiresAt ?? undefined,
      createdAt: request.createdAt,
      updatedAt: request.updatedAt ?? undefined,
    });
  }
}
