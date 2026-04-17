import { Inject, Injectable } from '@nestjs/common';
import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { AccountRequestStatus } from '@persistence/entities/enums';
import { FUNDING_REQUEST_REPOSITORY } from '@shared/constants/injection-tokens';
import { formatPersonName } from '@shared/utils';
import { FundingRequestNotFoundError } from '@core/domain/funding-request/errors';
import { FundingValidationService } from '@core/domain/funding-request/services';
import { GetFundingRequestQuery } from './get-funding-request.query';
import { GetFundingRequestResult } from './get-funding-request.result';
import type { FundingRequestRepositoryPort } from '../../ports/funding-request-repository.port';

@Injectable()
@QueryHandler(GetFundingRequestQuery)
export class GetFundingRequestHandler
  implements IQueryHandler<GetFundingRequestQuery, GetFundingRequestResult>
{
  constructor(
    @Inject(FUNDING_REQUEST_REPOSITORY)
    private readonly repository: FundingRequestRepositoryPort,
  ) {}

  async execute(
    query: GetFundingRequestQuery,
  ): Promise<GetFundingRequestResult> {
    const request = await this.repository.findById(query.requestId);
    if (!request) {
      throw new FundingRequestNotFoundError(query.requestId);
    }

    return this.mapToResult(request);
  }

  private mapToResult(
    request: Awaited<ReturnType<FundingRequestRepositoryPort['findById']>> &
      object,
  ): GetFundingRequestResult {
    const status = request.status as AccountRequestStatus;

    return new GetFundingRequestResult({
      id: request.id,
      accountId: request.accountId,
      accountName: request.account?.name ?? undefined,
      requesterId: request.requesterId ?? '',
      requesterName: formatPersonName(
        request.requester?.firstName,
        request.requester?.lastName,
      ),
      requestDate: request.requestDate,
      status,
      statusDisplayName: FundingValidationService.getStatusDisplayName(status),
      amount: request.amount?.toString(),
      currency: request.currency ?? undefined,
      details: request.details as any,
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
