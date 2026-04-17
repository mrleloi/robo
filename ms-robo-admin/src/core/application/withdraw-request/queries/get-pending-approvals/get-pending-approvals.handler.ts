import { Inject, Injectable } from '@nestjs/common';
import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { AccountRequestStatus } from '@persistence/entities/enums';
import { WITHDRAW_REQUEST_REPOSITORY } from '@shared/constants/injection-tokens';
import { WithdrawValidationService } from '@core/domain/withdraw-request/services';
import { GetPendingApprovalsQuery } from './get-pending-approvals.query';
import {
  GetWithdrawRequestsResult,
  WithdrawRequestListItem,
} from '../get-withdraw-requests/get-withdraw-requests.result';
import type { WithdrawRequestRepositoryPort } from '../../ports/withdraw-request-repository.port';

@Injectable()
@QueryHandler(GetPendingApprovalsQuery)
export class GetPendingApprovalsHandler
  implements IQueryHandler<GetPendingApprovalsQuery, GetWithdrawRequestsResult>
{
  constructor(
    @Inject(WITHDRAW_REQUEST_REPOSITORY)
    private readonly repository: WithdrawRequestRepositoryPort,
  ) {}

  async execute(
    query: GetPendingApprovalsQuery,
  ): Promise<GetWithdrawRequestsResult> {
    const result = await this.repository.findPendingApprovals({
      page: query.page,
      limit: query.limit,
      sortBy: query.sortBy,
      sortOrder: query.sortOrder,
    });

    const data: WithdrawRequestListItem[] = result.data.map((request) => {
      const status = request.status as AccountRequestStatus;

      return {
        id: request.id,
        accountId: request.accountId,
        requesterId: request.requesterId || '',
        requesterName: request.requester
          ? `${request.requester.firstName || ''} ${request.requester.lastName || ''}`.trim()
          : undefined,
        requestType: request.requestType as any,
        requestDate: request.requestDate,
        status,
        statusDisplayName:
          WithdrawValidationService.getStatusDisplayName(status),
        amount: request.amount?.toString(),
        currency: request.currency ?? undefined,
        details: request.details ?? undefined,
        expiresAt: request.expiresAt ?? undefined,
        createdAt: request.createdAt,
        updatedAt: request.updatedAt ?? undefined,
      };
    });

    return new GetWithdrawRequestsResult(
      data,
      result.total,
      result.page,
      result.limit,
      result.totalPages,
    );
  }
}
