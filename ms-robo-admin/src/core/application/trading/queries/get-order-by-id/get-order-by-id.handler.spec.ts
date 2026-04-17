import { GetOrderByIdHandler } from './get-order-by-id.handler';
import { GetOrderByIdQuery } from './get-order-by-id.query';
import { GetOrderByIdResult } from './get-order-by-id.result';
import {
  AccountRepository,
  AccountMovementRepository,
} from '@persistence/repositories';
import {
  AccountMovementEntity,
  OrderStatus,
  TradeSource,
} from '@persistence/entities';
import {
  OrderNotFoundError,
  AccountAccessDeniedForOrderError,
} from '@core/domain/trading/errors';
import Decimal from 'decimal.js';

describe('GetOrderByIdHandler', () => {
  let handler: GetOrderByIdHandler;
  let accountRepository: jest.Mocked<AccountRepository>;
  let movementRepository: jest.Mocked<AccountMovementRepository>;

  const mockDate = new Date('2024-01-15T10:00:00Z');
  const mockDueDate = new Date('2024-01-20T10:00:00Z');

  const mockOrder = {
    id: 'MOV-00000001',
    importCode: null,
    tradeSource: TradeSource.INTERNAL,
    accountId: 'ACC-00000001',
    lastBizDate: mockDate,
    transRefCode: 'TXN-00001',
    agentId: null,
    instrumentId: 'INS-00000001',
    fCurrency: 'SGD',
    bCurrency: null,
    tCurrency: null,
    fbCurrRate: null,
    btCurrRate: null,
    ftCurrRate: null,
    transCode: 'BUY',
    transSubCode: 'MARKET',
    transRefSuffix: null,
    transDesc: 'Buy 100 shares of AAPL',
    settleMode: null,
    chargeCode: null,
    counterParty: null,
    quantity: new Decimal(100),
    fPrice: new Decimal(150.5),
    fBrokerage: null,
    fCharges: null,
    fAmount: new Decimal(15050),
    bPrice: null,
    bBrokerage: null,
    bCharges: null,
    bAmount: null,
    tPrice: null,
    tBrokerage: null,
    tCharges: null,
    tAmount: null,
    dueDate: mockDueDate,
    prcDate: null,
    transStatus: OrderStatus.PENDING,
    parentId: null,
    relDocNo: null,
    eTransCode: null,
    eDesc: null,
    remarks: null,
    account: {
      id: 'ACC-00000001',
      name: 'Test Account',
    },
    instrument: {
      id: 'INS-00000001',
      name: 'Apple Inc.',
      shortName: 'AAPL',
    },
    createdAt: mockDate,
    updatedAt: mockDate,
    createdBy: 'system',
    createdIp: '127.0.0.1',
    updatedBy: null,
    updatedIp: null,
  } as unknown as AccountMovementEntity;

  beforeEach(() => {
    accountRepository = {
      findById: jest.fn(),
      findByName: jest.fn(),
      findByAgent: jest.fn(),
      findByStatus: jest.fn(),
      findDefaultByUserId: jest.fn(),
      isOwnedByUser: jest.fn(),
      findByUserIdWithPortfolios: jest.fn(),
      findAll: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      softDelete: jest.fn(),
    } as jest.Mocked<AccountRepository>;

    movementRepository = {
      findById: jest.fn(),
      findByTransRefCode: jest.fn(),
      findByAccount: jest.fn(),
      findByAccountWithFilters: jest.fn(),
      findOpenOrders: jest.fn(),
      findByAccountAndInstrument: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      updateStatus: jest.fn(),
    } as jest.Mocked<AccountMovementRepository>;

    handler = new GetOrderByIdHandler(accountRepository, movementRepository);
  });

  describe('execute', () => {
    it('should return order details when found and user has access', async () => {
      // Arrange
      const query = new GetOrderByIdQuery('MOV-00000001', 'USR-00000001');
      movementRepository.findById.mockResolvedValue(mockOrder);
      accountRepository.isOwnedByUser.mockResolvedValue(true);

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result).toBeInstanceOf(GetOrderByIdResult);
      expect(result.id).toBe('MOV-00000001');
      expect(result.transRefCode).toBe('TXN-00001');
      expect(result.accountId).toBe('ACC-00000001');
      expect(result.accountName).toBe('Test Account');
      expect(result.instrumentId).toBe('INS-00000001');
      expect(result.instrumentName).toBe('Apple Inc.');
      expect(result.instrumentSymbol).toBe('AAPL');
      expect(result.side).toBe('buy');
      expect(result.orderType).toBe('market');
      expect(result.quantity).toBe(100);
      expect(result.price).toBe(150.5);
      expect(result.amount).toBe(15050);
      expect(result.currency).toBe('SGD');
      expect(result.status).toBe(OrderStatus.PENDING);
      expect(result.orderDate).toEqual(mockDate);
      expect(result.settlementDate).toEqual(mockDueDate);
      expect(result.description).toBe('Buy 100 shares of AAPL');
      expect(movementRepository.findById).toHaveBeenCalledWith('MOV-00000001');
      expect(accountRepository.isOwnedByUser).toHaveBeenCalledWith(
        'ACC-00000001',
        'USR-00000001',
      );
    });

    it('should throw OrderNotFoundError when order does not exist', async () => {
      // Arrange
      const query = new GetOrderByIdQuery('MOV-99999999', 'USR-00000001');
      movementRepository.findById.mockResolvedValue(null);

      // Act & Assert
      await expect(handler.execute(query)).rejects.toThrow(OrderNotFoundError);
      await expect(handler.execute(query)).rejects.toThrow(
        "Order with identifier 'MOV-99999999' not found",
      );
      expect(movementRepository.findById).toHaveBeenCalledWith('MOV-99999999');
      expect(accountRepository.isOwnedByUser).not.toHaveBeenCalled();
    });

    it('should throw AccountAccessDeniedForOrderError when user does not have access to account', async () => {
      // Arrange
      const query = new GetOrderByIdQuery('MOV-00000001', 'USR-00000002');
      movementRepository.findById.mockResolvedValue(mockOrder);
      accountRepository.isOwnedByUser.mockResolvedValue(false);

      // Act & Assert
      await expect(handler.execute(query)).rejects.toThrow(
        AccountAccessDeniedForOrderError,
      );
      await expect(handler.execute(query)).rejects.toThrow(
        "You do not have access to account 'ACC-00000001'",
      );
      expect(movementRepository.findById).toHaveBeenCalledWith('MOV-00000001');
      expect(accountRepository.isOwnedByUser).toHaveBeenCalledWith(
        'ACC-00000001',
        'USR-00000002',
      );
    });

    it('should handle order with null optional fields gracefully', async () => {
      // Arrange
      const orderWithNulls = {
        ...mockOrder,
        instrumentId: null,
        transCode: null,
        transSubCode: null,
        quantity: null,
        fPrice: null,
        fAmount: null,
        fCurrency: null,
        dueDate: null,
        transDesc: null,
        account: { id: 'ACC-00000001', name: null },
        instrument: undefined,
      } as unknown as AccountMovementEntity;
      const query = new GetOrderByIdQuery('MOV-00000001', 'USR-00000001');
      movementRepository.findById.mockResolvedValue(orderWithNulls);
      accountRepository.isOwnedByUser.mockResolvedValue(true);

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result).toBeInstanceOf(GetOrderByIdResult);
      expect(result.instrumentId).toBe('');
      expect(result.instrumentName).toBe('');
      expect(result.instrumentSymbol).toBe('');
      expect(result.side).toBe('');
      expect(result.orderType).toBe('market');
      expect(result.quantity).toBe(0);
      expect(result.price).toBe(0);
      expect(result.amount).toBe(0);
      expect(result.currency).toBe('SGD');
      expect(result.accountName).toBe('');
      expect(result.description).toBe('');
    });
  });
});
