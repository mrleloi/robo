import { GetOrderByIdHandler } from '@core/application/trading/queries/get-order-by-id/get-order-by-id.handler';
import { GetOrderByIdQuery } from '@core/application/trading/queries/get-order-by-id/get-order-by-id.query';
import { OrderStatus } from '@persistence/entities';
import {
  createMockAccountRepository,
  createMockAccountMovementRepository,
} from '@test/helpers';
import {
  OrderNotFoundError,
  AccountAccessDeniedForOrderError,
} from '@core/domain/trading/errors';
import { Decimal } from 'decimal.js';

describe('GetOrderByIdHandler', () => {
  let handler: GetOrderByIdHandler;
  let accountRepository: ReturnType<typeof createMockAccountRepository>;
  let movementRepository: ReturnType<
    typeof createMockAccountMovementRepository
  >;

  const mockOrder = {
    id: 'ORD-00000001',
    transRefCode: 'TRX-12345',
    accountId: 'ACC-00000001',
    account: { name: 'My Trading Account' },
    instrumentId: 'INS-00000001',
    instrument: { name: 'Apple Inc.', shortName: 'AAPL' },
    transCode: 'BUY',
    transSubCode: 'LIMIT',
    quantity: new Decimal(100),
    fPrice: new Decimal(150.5),
    fAmount: new Decimal(15050),
    fCurrency: 'USD',
    transStatus: OrderStatus.FILLED,
    lastBizDate: new Date('2024-01-15'),
    dueDate: new Date('2024-01-17'),
    transDesc: 'Limit buy order for AAPL',
    createdAt: new Date('2024-01-15'),
    updatedAt: new Date('2024-01-15'),
  };

  beforeEach(() => {
    accountRepository = createMockAccountRepository();
    movementRepository = createMockAccountMovementRepository();

    handler = new GetOrderByIdHandler(accountRepository, movementRepository);
  });

  describe('execute', () => {
    it('should return order details successfully', async () => {
      // Arrange
      const query = new GetOrderByIdQuery('ORD-00000001', 'USR-00000001');

      movementRepository.findById.mockResolvedValue(mockOrder as any);
      accountRepository.isOwnedByUser.mockResolvedValue(true);

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result).toBeDefined();
      expect(result.id).toBe('ORD-00000001');
      expect(result.transRefCode).toBe('TRX-12345');
      expect(result.accountId).toBe('ACC-00000001');
      expect(result.accountName).toBe('My Trading Account');
      expect(result.instrumentId).toBe('INS-00000001');
      expect(result.instrumentName).toBe('Apple Inc.');
      expect(result.instrumentSymbol).toBe('AAPL');
      expect(result.side).toBe('buy');
      expect(result.orderType).toBe('limit');
      expect(result.quantity).toBe(100);
      expect(result.price).toBe(150.5);
      expect(result.amount).toBe(15050);
      expect(result.currency).toBe('USD');
      expect(result.status).toBe(OrderStatus.FILLED);
    });

    it('should throw OrderNotFoundError when order does not exist', async () => {
      // Arrange
      const query = new GetOrderByIdQuery('ORD-99999999', 'USR-00000001');

      movementRepository.findById.mockResolvedValue(null);

      // Act & Assert
      await expect(handler.execute(query)).rejects.toThrow(OrderNotFoundError);
    });

    it('should throw AccountAccessDeniedForOrderError when user does not own the account', async () => {
      // Arrange
      const query = new GetOrderByIdQuery('ORD-00000001', 'USR-00000002');

      movementRepository.findById.mockResolvedValue(mockOrder as any);
      accountRepository.isOwnedByUser.mockResolvedValue(false);

      // Act & Assert
      await expect(handler.execute(query)).rejects.toThrow(
        AccountAccessDeniedForOrderError,
      );
    });

    it('should verify account ownership with correct parameters', async () => {
      // Arrange
      const query = new GetOrderByIdQuery('ORD-00000001', 'USR-00000001');

      movementRepository.findById.mockResolvedValue(mockOrder as any);
      accountRepository.isOwnedByUser.mockResolvedValue(true);

      // Act
      await handler.execute(query);

      // Assert
      expect(accountRepository.isOwnedByUser).toHaveBeenCalledWith(
        'ACC-00000001',
        'USR-00000001',
      );
    });

    it('should handle order with null optional fields', async () => {
      // Arrange
      const orderWithNulls = {
        ...mockOrder,
        account: null,
        instrument: null,
        instrumentId: null,
        transCode: null,
        transSubCode: null,
        quantity: null,
        fPrice: null,
        fAmount: null,
        fCurrency: null,
        dueDate: null,
        transDesc: null,
        updatedAt: null,
      };

      const query = new GetOrderByIdQuery('ORD-00000001', 'USR-00000001');

      movementRepository.findById.mockResolvedValue(orderWithNulls as any);
      accountRepository.isOwnedByUser.mockResolvedValue(true);

      // Act
      const result = await handler.execute(query);

      // Assert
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

    it('should include description in the result', async () => {
      // Arrange
      const query = new GetOrderByIdQuery('ORD-00000001', 'USR-00000001');

      movementRepository.findById.mockResolvedValue(mockOrder as any);
      accountRepository.isOwnedByUser.mockResolvedValue(true);

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result.description).toBe('Limit buy order for AAPL');
    });

    it('should include dates in the result', async () => {
      // Arrange
      const query = new GetOrderByIdQuery('ORD-00000001', 'USR-00000001');

      movementRepository.findById.mockResolvedValue(mockOrder as any);
      accountRepository.isOwnedByUser.mockResolvedValue(true);

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result.orderDate).toEqual(new Date('2024-01-15'));
      expect(result.settlementDate).toEqual(new Date('2024-01-17'));
      expect(result.createdAt).toEqual(new Date('2024-01-15'));
      expect(result.updatedAt).toEqual(new Date('2024-01-15'));
    });
  });
});
