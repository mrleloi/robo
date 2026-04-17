import { Inject, Injectable } from '@nestjs/common';
import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { AccountRequestStatus } from '@persistence/entities/enums';
import { FundDepositDetails } from '@persistence/entities/account/account-request.entity';
import { FUNDING_REQUEST_REPOSITORY } from '@shared/constants/injection-tokens';
import { FundingRequestNotFoundError } from '@core/domain/funding-request/errors';
import { FundingValidationService } from '@core/domain/funding-request/services';
import { formatUserName } from '@core/application/shared/utils/format-user-name.util';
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

  private mapToResult(request: any): GetFundingRequestResult {
    const status = request.status as AccountRequestStatus;

    return new GetFundingRequestResult(
      request.id,
      request.accountId,
      request.account?.name ?? undefined,
      request.requesterId ?? '',
      formatUserName(request.requester),
      request.requestDate,
      status,
      FundingValidationService.getStatusDisplayName(status),
      request.amount?.toString(),
      request.currency ?? undefined,
      request.details as FundDepositDetails | undefined,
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
