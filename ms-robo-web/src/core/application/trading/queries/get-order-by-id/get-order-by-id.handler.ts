import { Injectable } from '@nestjs/common';
import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { GetOrderByIdQuery } from './get-order-by-id.query';
import { GetOrderByIdResult } from './get-order-by-id.result';
import {
  AccountRepository,
  AccountMovementRepository,
} from '@persistence/repositories';
import {
  OrderNotFoundError,
  AccountAccessDeniedForOrderError,
} from '@core/domain/trading/errors';

@Injectable()
@QueryHandler(GetOrderByIdQuery)
export class GetOrderByIdHandler
  implements IQueryHandler<GetOrderByIdQuery, GetOrderByIdResult>
{
  constructor(
    private readonly accountRepository: AccountRepository,
    private readonly movementRepository: AccountMovementRepository,
  ) {}

  async execute(query: GetOrderByIdQuery): Promise<GetOrderByIdResult> {
    // Find the order
    const order = await this.movementRepository.findById(query.orderId);
    if (!order) {
      throw new OrderNotFoundError(query.orderId);
    }

    // Validate user has access to the account
    const hasAccess = await this.accountRepository.isOwnedByUser(
      order.accountId,
      query.userId,
    );
    if (!hasAccess) {
      throw new AccountAccessDeniedForOrderError(order.accountId);
    }

    return new GetOrderByIdResult(
      order.id,
      order.transRefCode,
      order.accountId,
      order.account?.name ?? '',
      order.instrumentId ?? '',
      order.instrument?.name ?? '',
      order.instrument?.shortName ?? '',
      order.transCode?.toLowerCase() ?? '',
      order.transSubCode?.toLowerCase() ?? 'market',
      order.quantity?.toNumber() ?? 0,
      order.fPrice?.toNumber() ?? 0,
      order.fAmount?.toNumber() ?? 0,
      order.fCurrency ?? 'SGD',
      order.transStatus,
      order.lastBizDate,
      order.dueDate ?? new Date(),
      order.transDesc ?? '',
      order.createdAt,
      order.updatedAt ?? order.createdAt,
    );
  }
}
