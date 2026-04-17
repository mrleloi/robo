import { Decimal } from 'decimal.js';
import { CreateInvestmentRedemptionHandler } from '@core/application/withdraw-request/commands/create-investment-redemption/create-investment-redemption.handler';
import { CreateInvestmentRedemptionCommand } from '@core/application/withdraw-request/commands/create-investment-redemption/create-investment-redemption.command';
import { AccountHoldingRepository } from '@persistence/repositories';
import {
  AccountRequestStatus,
  AccountRequestType,
} from '@persistence/entities/enums';
import {
  HoldingNotFoundError,
  InsufficientHoldingsError,
  DuplicatePendingRequestError,
} from '@core/domain/withdraw-request/errors';
import {
  createMockWithdrawRequestRepository,
  createMockWithdrawNotificationPort,
} from '@test/helpers';
import { TEST_IPS } from '@test/fixtures/test-credentials';

describe('CreateInvestmentRedemptionHandler', () => {
  let handler: CreateInvestmentRedemptionHandler;
  let repository: ReturnType<typeof createMockWithdrawRequestRepository>;
  let notification: ReturnType<typeof createMockWithdrawNotificationPort>;
  let holdingRepository: jest.Mocked<AccountHoldingRepository>;

  const mockHolding = {
    id: 'HLD-00000001',
    accountId: 'ACC-00000001',
    instrumentId: 'INS-00000001',
    quantity: new Decimal('100'),
    averagePrice: new Decimal('50'),
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockRequest = {
    id: 'REQ-00000001',
    accountId: 'ACC-00000001',
    requesterId: 'USR-00000001',
    requestType: AccountRequestType.INVESTMENT_REDEMPTION,
    status: AccountRequestStatus.DRAFT,
    details: {
      holdingId: 'HLD-00000001',
      instrumentId: 'INS-00000001',
      instrumentCode: 'AAPL',
      instrumentName: 'Apple Inc.',
      quantity: 50,
      redemptionType: 'partial',
    },
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(() => {
    repository = createMockWithdrawRequestRepository();
    notification = createMockWithdrawNotificationPort();

    holdingRepository = {
      findById: jest.fn(),
      findByAccountId: jest.fn(),
      findByAccountAndInstrument: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    } as unknown as jest.Mocked<AccountHoldingRepository>;

    handler = new CreateInvestmentRedemptionHandler(
      repository,
      notification,
      holdingRepository,
    );
  });

  describe('execute', () => {
    it('should create investment redemption request successfully', async () => {
      // Arrange
      const command = new CreateInvestmentRedemptionCommand(
        'ACC-00000001',
        'USR-00000001',
        'HLD-00000001',
        'INS-00000001',
        'AAPL',
        'Apple Inc.',
        50,
        'partial',
        'USD',
        new Decimal('2500'),
        'USR-00000001',
        '192.168.1.1',
      );

      holdingRepository.findById.mockResolvedValue(mockHolding as any);
      repository.hasPendingRequest.mockResolvedValue(false);
      repository.create.mockResolvedValue(mockRequest as any);

      // Act
      const result = await handler.execute(command);

      // Assert
      expect(result).toBeDefined();
      expect(result.id).toBe('REQ-00000001');
      expect(result.status).toBe(AccountRequestStatus.DRAFT);
    });

    it('should throw HoldingNotFoundError when holding does not exist', async () => {
      // Arrange
      const command = new CreateInvestmentRedemptionCommand(
        'ACC-00000001',
        'USR-00000001',
        'HLD-99999999',
        'INS-00000001',
        'AAPL',
        'Apple Inc.',
        50,
        'partial',
        'USD',
        null,
        'USR-00000001',
      );

      holdingRepository.findById.mockResolvedValue(null);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(
        HoldingNotFoundError,
      );
    });

    it('should throw HoldingNotFoundError when holding belongs to different account', async () => {
      // Arrange
      const command = new CreateInvestmentRedemptionCommand(
        'ACC-00000002', // Different account
        'USR-00000001',
        'HLD-00000001',
        'INS-00000001',
        'AAPL',
        'Apple Inc.',
        50,
        'partial',
        'USD',
        null,
        'USR-00000001',
      );

      holdingRepository.findById.mockResolvedValue(mockHolding as any);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(
        HoldingNotFoundError,
      );
    });

    it('should throw InsufficientHoldingsError when quantity exceeds available', async () => {
      // Arrange
      const command = new CreateInvestmentRedemptionCommand(
        'ACC-00000001',
        'USR-00000001',
        'HLD-00000001',
        'INS-00000001',
        'AAPL',
        'Apple Inc.',
        150, // More than available 100
        'partial',
        'USD',
        null,
        'USR-00000001',
      );

      holdingRepository.findById.mockResolvedValue(mockHolding as any);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(
        InsufficientHoldingsError,
      );
    });

    it('should throw DuplicatePendingRequestError when pending request exists', async () => {
      // Arrange
      const command = new CreateInvestmentRedemptionCommand(
        'ACC-00000001',
        'USR-00000001',
        'HLD-00000001',
        'INS-00000001',
        'AAPL',
        'Apple Inc.',
        50,
        'partial',
        'USD',
        null,
        'USR-00000001',
      );

      holdingRepository.findById.mockResolvedValue(mockHolding as any);
      repository.hasPendingRequest.mockResolvedValue(true);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(
        DuplicatePendingRequestError,
      );
    });

    it('should validate full redemption requires entire quantity', async () => {
      // Arrange
      const command = new CreateInvestmentRedemptionCommand(
        'ACC-00000001',
        'USR-00000001',
        'HLD-00000001',
        'INS-00000001',
        'AAPL',
        'Apple Inc.',
        50, // Not full quantity (100)
        'full', // Full redemption type
        'USD',
        null,
        'USR-00000001',
      );

      holdingRepository.findById.mockResolvedValue(mockHolding as any);

      // Act & Assert - should throw because full redemption requires all holdings
      await expect(handler.execute(command)).rejects.toThrow();
    });

    it('should allow full redemption with entire quantity', async () => {
      // Arrange
      const command = new CreateInvestmentRedemptionCommand(
        'ACC-00000001',
        'USR-00000001',
        'HLD-00000001',
        'INS-00000001',
        'AAPL',
        'Apple Inc.',
        100, // Full quantity
        'full',
        'USD',
        new Decimal('5000'),
        'USR-00000001',
      );

      holdingRepository.findById.mockResolvedValue(mockHolding as any);
      repository.hasPendingRequest.mockResolvedValue(false);
      repository.create.mockResolvedValue({
        ...mockRequest,
        details: {
          ...mockRequest.details,
          quantity: 100,
          redemptionType: 'full',
        },
      } as any);

      // Act
      const result = await handler.execute(command);

      // Assert
      expect(result).toBeDefined();
    });

    it('should call repository.create with correct details', async () => {
      // Arrange
      const command = new CreateInvestmentRedemptionCommand(
        'ACC-00000001',
        'USR-00000001',
        'HLD-00000001',
        'INS-00000001',
        'AAPL',
        'Apple Inc.',
        50,
        'partial',
        'THB',
        new Decimal('2500'),
        'admin',
        TEST_IPS.DEFAULT,
      );

      holdingRepository.findById.mockResolvedValue(mockHolding as any);
      repository.hasPendingRequest.mockResolvedValue(false);
      repository.create.mockResolvedValue(mockRequest as any);

      // Act
      await handler.execute(command);

      // Assert
      expect(repository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          accountId: 'ACC-00000001',
          requesterId: 'USR-00000001',
          requestType: AccountRequestType.INVESTMENT_REDEMPTION,
          status: AccountRequestStatus.DRAFT,
          currency: 'THB',
          details: expect.objectContaining({
            holdingId: 'HLD-00000001',
            instrumentId: 'INS-00000001',
            instrumentCode: 'AAPL',
            instrumentName: 'Apple Inc.',
            quantity: 50,
            redemptionType: 'partial',
          }),
          createdBy: 'admin',
          createdIp: TEST_IPS.DEFAULT,
        }),
      );
    });

    it('should send notification after creating request', async () => {
      // Arrange
      const command = new CreateInvestmentRedemptionCommand(
        'ACC-00000001',
        'USR-00000001',
        'HLD-00000001',
        'INS-00000001',
        'AAPL',
        'Apple Inc.',
        50,
        'partial',
        'USD',
        null,
        'USR-00000001',
      );

      holdingRepository.findById.mockResolvedValue(mockHolding as any);
      repository.hasPendingRequest.mockResolvedValue(false);
      repository.create.mockResolvedValue(mockRequest as any);

      // Act
      await handler.execute(command);

      // Assert
      expect(notification.notifyRequestCreated).toHaveBeenCalledWith(
        mockRequest,
      );
    });

    it('should handle null quantity in holding gracefully', async () => {
      // Arrange
      const holdingWithNullQuantity = {
        ...mockHolding,
        quantity: null,
      };

      const command = new CreateInvestmentRedemptionCommand(
        'ACC-00000001',
        'USR-00000001',
        'HLD-00000001',
        'INS-00000001',
        'AAPL',
        'Apple Inc.',
        50,
        'partial',
        'USD',
        null,
        'USR-00000001',
      );

      holdingRepository.findById.mockResolvedValue(
        holdingWithNullQuantity as any,
      );

      // Act & Assert - should throw InsufficientHoldingsError because available is 0
      await expect(handler.execute(command)).rejects.toThrow(
        InsufficientHoldingsError,
      );
    });
  });
});
