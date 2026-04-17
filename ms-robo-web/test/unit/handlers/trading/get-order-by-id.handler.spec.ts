import { GetOrderByIdHandler } from '@core/application/trading/queries/get-order-by-id/get-order-by-id.handler';
import { GetOrderByIdQuery } from '@core/application/trading/queries/get-order-by-id/get-order-by-id.query';
import { OrderStatus } from '@persistence/entities';
import {
  OrderNotFoundError,
  AccountAccessDeniedForOrderError,
} from '@core/domain/trading/errors';
import Decimal from 'decimal.js';

describe('GetOrderByIdHandler', () => {
  let handler: GetOrderByIdHandler;
  let accountRepository: any;
  let movementRepository: any;

  const mockOrder = {
    id: 'MOV-00000001',
    transRefCode: 'ORD-123-ABC',
    accountId: 'ACC-00000001',
    account: { name: 'Test Account' },
    instrumentId: 'INS-001',
    instrument: { name: 'Apple Inc.', shortName: 'AAPL' },
    transCode: 'BUY',
    transSubCode: 'LIMIT',
    quantity: new Decimal(100),
    fPrice: new Decimal(150),
    fAmount: new Decimal(15000),
    fCurrency: 'USD',
    transStatus: OrderStatus.NEW,
    lastBizDate: new Date('2025-01-15'),
    dueDate: new Date('2025-01-17'),
    transDesc: 'Buy 100 units of Apple Inc.',
    createdAt: new Date('2025-01-15T10:00:00Z'),
    updatedAt: new Date('2025-01-15T10:00:00Z'),
  };

  beforeEach(() => {
    accountRepository = {
      isOwnedByUser: jest.fn(),
    };

    movementRepository = {
      findById: jest.fn(),
    };

    handler = new GetOrderByIdHandler(accountRepository, movementRepository);
  });

  describe('execute', () => {
    it('should return order details successfully', async () => {
      const query = new GetOrderByIdQuery('MOV-00000001', 'user-123');

      movementRepository.findById.mockResolvedValue(mockOrder);
      accountRepository.isOwnedByUser.mockResolvedValue(true);

      const result = await handler.execute(query);

      expect(result.id).toBe('MOV-00000001');
      expect(result.transRefCode).toBe('ORD-123-ABC');
      expect(result.accountId).toBe('ACC-00000001');
      expect(result.accountName).toBe('Test Account');
      expect(result.instrumentId).toBe('INS-001');
      expect(result.instrumentName).toBe('Apple Inc.');
      expect(result.instrumentSymbol).toBe('AAPL');
      expect(result.side).toBe('buy');
      expect(result.orderType).toBe('limit');
      expect(result.quantity).toBe(100);
      expect(result.price).toBe(150);
      expect(result.amount).toBe(15000);
      expect(result.currency).toBe('USD');
      expect(result.status).toBe(OrderStatus.NEW);
    });

    it('should throw error when order not found', async () => {
      const query = new GetOrderByIdQuery('MOV-NONEXISTENT', 'user-123');

      movementRepository.findById.mockResolvedValue(null);

      await expect(handler.execute(query)).rejects.toThrow(OrderNotFoundError);
    });

    it('should throw error when user does not have access', async () => {
      const query = new GetOrderByIdQuery('MOV-00000001', 'other-user');

      movementRepository.findById.mockResolvedValue(mockOrder);
      accountRepository.isOwnedByUser.mockResolvedValue(false);

      await expect(handler.execute(query)).rejects.toThrow(
        AccountAccessDeniedForOrderError,
      );
    });

    it('should handle order with null optional fields', async () => {
      const query = new GetOrderByIdQuery('MOV-00000002', 'user-123');

      const orderWithNulls = {
        id: 'MOV-00000002',
        transRefCode: 'ORD-456-DEF',
        accountId: 'ACC-00000001',
        account: null,
        instrumentId: null,
        instrument: null,
        transCode: null,
        transSubCode: null,
        quantity: null,
        fPrice: null,
        fAmount: null,
        fCurrency: null,
        transStatus: OrderStatus.NEW,
        lastBizDate: new Date('2025-01-15'),
        dueDate: null,
        transDesc: null,
        createdAt: new Date('2025-01-15T10:00:00Z'),
        updatedAt: null,
      };

      movementRepository.findById.mockResolvedValue(orderWithNulls);
      accountRepository.isOwnedByUser.mockResolvedValue(true);

      const result = await handler.execute(query);

      expect(result.accountName).toBe('');
      expect(result.instrumentId).toBe('');
      expect(result.instrumentName).toBe('');
      expect(result.instrumentSymbol).toBe('');
      expect(result.side).toBe('');
      expect(result.orderType).toBe('market');
      expect(result.quantity).toBe(0);
      expect(result.price).toBe(0);
      expect(result.amount).toBe(0);
      expect(result.currency).toBe('SGD');
    });

    it('should return market order type for MARKET subcode', async () => {
      const query = new GetOrderByIdQuery('MOV-00000003', 'user-123');

      const marketOrder = {
        ...mockOrder,
        id: 'MOV-00000003',
        transSubCode: 'MARKET',
      };

      movementRepository.findById.mockResolvedValue(marketOrder);
      accountRepository.isOwnedByUser.mockResolvedValue(true);

      const result = await handler.execute(query);

      expect(result.orderType).toBe('market');
    });

    it('should return sell side for SELL transCode', async () => {
      const query = new GetOrderByIdQuery('MOV-00000004', 'user-123');

      const sellOrder = {
        ...mockOrder,
        id: 'MOV-00000004',
        transCode: 'SELL',
      };

      movementRepository.findById.mockResolvedValue(sellOrder);
      accountRepository.isOwnedByUser.mockResolvedValue(true);

      const result = await handler.execute(query);

      expect(result.side).toBe('sell');
    });
  });
});
