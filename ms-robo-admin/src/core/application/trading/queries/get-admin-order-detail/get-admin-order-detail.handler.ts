import { Injectable } from '@nestjs/common';
import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { GetAdminOrderDetailQuery } from './get-admin-order-detail.query';
import { GetAdminOrderDetailResult } from './get-admin-order-detail.result';
import { AccountMovementRepository } from '@persistence/repositories';
import { OrderNotFoundError } from '@core/domain/trading/errors';

@Injectable()
@QueryHandler(GetAdminOrderDetailQuery)
export class GetAdminOrderDetailHandler
  implements IQueryHandler<GetAdminOrderDetailQuery, GetAdminOrderDetailResult>
{
  constructor(private readonly movementRepository: AccountMovementRepository) {}

  async execute(
    query: GetAdminOrderDetailQuery,
  ): Promise<GetAdminOrderDetailResult> {
    const order = await this.movementRepository.findById(query.orderId);
    if (!order) {
      throw new OrderNotFoundError(query.orderId);
    }

    return new GetAdminOrderDetailResult(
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
      order.fCurrency,
      order.bCurrency,
      order.fbCurrRate?.toNumber() ?? 0,
      order.eTransCode,
      order.transStatus,
      order.lastBizDate,
      order.dueDate ?? new Date(),
      order.transDesc ?? '',
      order.remarks,
      order.createdAt,
      order.updatedAt ?? order.createdAt,
    );
  }
}
