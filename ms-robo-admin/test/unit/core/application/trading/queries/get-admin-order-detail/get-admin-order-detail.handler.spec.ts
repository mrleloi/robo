import { GetAdminOrderDetailHandler } from '@core/application/trading/queries/get-admin-order-detail/get-admin-order-detail.handler';
import { GetAdminOrderDetailQuery } from '@core/application/trading/queries/get-admin-order-detail/get-admin-order-detail.query';
import { GetAdminOrderDetailResult } from '@core/application/trading/queries/get-admin-order-detail/get-admin-order-detail.result';
import { OrderNotFoundError } from '@core/domain/trading/errors';
import { createMockAccountMovementRepository } from '@test/helpers';
import { OrderStatus } from '@persistence/entities';
import Decimal from 'decimal.js';

describe('GetAdminOrderDetailHandler', () => {
  let handler: GetAdminOrderDetailHandler;
  let movementRepository: ReturnType<
    typeof createMockAccountMovementRepository
  >;

  const mockOrder = {
    id: 'MOV-001',
    transRefCode: 'ORD-123',
    accountId: 'ACC-001',
    account: { name: 'Test Account' },
    instrumentId: 'INST-001',
    instrument: { name: 'Fund A', shortName: 'FUNDA' },
    transCode: 'BUY',
    transSubCode: 'MARKET',
    quantity: new Decimal(100),
    fPrice: new Decimal(50),
    fAmount: new Decimal(5000),
    fCurrency: 'SGD',
    bCurrency: 'SGD',
    fbCurrRate: new Decimal(1),
    eTransCode: 'FNZ-001',
    transStatus: OrderStatus.FILLED,
    lastBizDate: new Date('2024-01-15'),
    dueDate: new Date('2024-01-17'),
    transDesc: 'Buy 100 Fund A',
    remarks: null,
    createdAt: new Date('2024-01-15T10:00:00Z'),
    updatedAt: new Date('2024-01-15T12:00:00Z'),
  };

  beforeEach(() => {
    movementRepository = createMockAccountMovementRepository();

    handler = new GetAdminOrderDetailHandler(movementRepository);
  });

  it('should return order detail', async () => {
    movementRepository.findById.mockResolvedValue(mockOrder as any);

    const query = new GetAdminOrderDetailQuery('MOV-001');
    const result = await handler.execute(query);

    expect(result).toBeInstanceOf(GetAdminOrderDetailResult);
    expect(result.id).toBe('MOV-001');
    expect(result.accountName).toBe('Test Account');
    expect(result.instrumentName).toBe('Fund A');
    expect(result.side).toBe('buy');
    expect(result.orderType).toBe('market');
    expect(result.quantity).toBe(100);
    expect(result.price).toBe(50);
    expect(result.amount).toBe(5000);
    expect(result.status).toBe(OrderStatus.FILLED);
  });

  it('should throw OrderNotFoundError when order not found', async () => {
    movementRepository.findById.mockResolvedValue(null);

    const query = new GetAdminOrderDetailQuery('MOV-999');

    await expect(handler.execute(query)).rejects.toThrow(OrderNotFoundError);
  });

  it('should handle order with null instrument/account relations', async () => {
    movementRepository.findById.mockResolvedValue({
      ...mockOrder,
      account: null,
      instrument: null,
    } as any);

    const query = new GetAdminOrderDetailQuery('MOV-001');
    const result = await handler.execute(query);

    expect(result.accountName).toBe('');
    expect(result.instrumentName).toBe('');
    expect(result.instrumentSymbol).toBe('');
  });

  it('should handle order with null optional fields', async () => {
    movementRepository.findById.mockResolvedValue({
      ...mockOrder,
      transCode: null,
      transSubCode: null,
      quantity: null,
      fPrice: null,
      fAmount: null,
      fbCurrRate: null,
      dueDate: null,
      transDesc: null,
    } as any);

    const query = new GetAdminOrderDetailQuery('MOV-001');
    const result = await handler.execute(query);

    expect(result.side).toBe('');
    expect(result.orderType).toBe('market');
    expect(result.quantity).toBe(0);
    expect(result.price).toBe(0);
    expect(result.amount).toBe(0);
  });
});
