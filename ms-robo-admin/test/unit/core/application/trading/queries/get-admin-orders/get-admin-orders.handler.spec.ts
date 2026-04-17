import { GetAdminOrdersHandler } from '@core/application/trading/queries/get-admin-orders/get-admin-orders.handler';
import { GetAdminOrdersQuery } from '@core/application/trading/queries/get-admin-orders/get-admin-orders.query';
import { GetAdminOrdersResult } from '@core/application/trading/queries/get-admin-orders/get-admin-orders.result';
import { createMockAccountMovementRepository } from '@test/helpers';
import { OrderStatus } from '@persistence/entities';
import Decimal from 'decimal.js';

describe('GetAdminOrdersHandler', () => {
  let handler: GetAdminOrdersHandler;
  let movementRepository: ReturnType<
    typeof createMockAccountMovementRepository
  >;

  beforeEach(() => {
    movementRepository = createMockAccountMovementRepository();

    handler = new GetAdminOrdersHandler(movementRepository);
  });

  it('should return paginated orders', async () => {
    movementRepository.findByAccountWithFilters.mockResolvedValue({
      data: [
        {
          id: 'MOV-001',
          accountId: 'ACC-001',
          instrumentId: 'INST-001',
          transCode: 'BUY',
          transStatus: OrderStatus.FILLED,
          quantity: new Decimal(100),
          fPrice: new Decimal(50),
          fAmount: new Decimal(5000),
          bCurrency: 'SGD',
          fCurrency: 'SGD',
          fbCurrRate: new Decimal(1),
          transRefCode: 'ORD-001',
          eTransCode: 'FNZ-001',
          lastBizDate: new Date(),
          remarks: null,
          createdAt: new Date(),
        },
      ],
      total: 1,
      page: 1,
      limit: 20,
      totalPages: 1,
    });

    const query = new GetAdminOrdersQuery(1, 20, 'lastBizDate', 'DESC');
    const result = await handler.execute(query);

    expect(result).toBeInstanceOf(GetAdminOrdersResult);
    expect(result.items).toHaveLength(1);
    expect(result.items[0].id).toBe('MOV-001');
    expect(result.items[0].quantity).toBe(100);
    expect(result.items[0].fPrice).toBe(50);
    expect(result.total).toBe(1);
  });

  it('should pass filters to repository', async () => {
    movementRepository.findByAccountWithFilters.mockResolvedValue({
      data: [],
      total: 0,
      page: 1,
      limit: 10,
      totalPages: 0,
    });

    const fromDate = new Date('2024-01-01');
    const toDate = new Date('2024-12-31');
    const query = new GetAdminOrdersQuery(
      1,
      10,
      'createdAt',
      'ASC',
      'ACC-001',
      'INST-001',
      OrderStatus.PENDING,
      'BUY',
      fromDate,
      toDate,
    );

    await handler.execute(query);

    expect(movementRepository.findByAccountWithFilters).toHaveBeenCalledWith(
      expect.objectContaining({
        accountId: 'ACC-001',
        instrumentId: 'INST-001',
        transStatus: OrderStatus.PENDING,
        transCode: 'BUY',
        fromDate,
        toDate,
      }),
      expect.objectContaining({
        page: 1,
        limit: 10,
        sortBy: 'createdAt',
        sortOrder: 'ASC',
      }),
    );
  });

  it('should handle null decimal fields gracefully', async () => {
    movementRepository.findByAccountWithFilters.mockResolvedValue({
      data: [
        {
          id: 'MOV-001',
          accountId: 'ACC-001',
          instrumentId: null,
          transCode: null,
          transStatus: OrderStatus.NEW,
          quantity: null,
          fPrice: null,
          fAmount: null,
          bCurrency: null,
          fCurrency: null,
          fbCurrRate: null,
          transRefCode: 'ORD-001',
          eTransCode: null,
          lastBizDate: new Date(),
          remarks: null,
          createdAt: new Date(),
        },
      ],
      total: 1,
      page: 1,
      limit: 20,
      totalPages: 1,
    });

    const query = new GetAdminOrdersQuery();
    const result = await handler.execute(query);

    expect(result.items[0].quantity).toBe(0);
    expect(result.items[0].fPrice).toBe(0);
    expect(result.items[0].fAmount).toBe(0);
    expect(result.items[0].fbCurrRate).toBe(0);
  });

  it('should return empty result', async () => {
    movementRepository.findByAccountWithFilters.mockResolvedValue({
      data: [],
      total: 0,
      page: 1,
      limit: 20,
      totalPages: 0,
    });

    const query = new GetAdminOrdersQuery();
    const result = await handler.execute(query);

    expect(result.items).toHaveLength(0);
    expect(result.total).toBe(0);
  });
});
