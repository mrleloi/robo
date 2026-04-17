import { CreateInvestmentRedemptionHandler } from '@core/application/withdraw-request/commands/create-investment-redemption/create-investment-redemption.handler';
import { CreateInvestmentRedemptionCommand } from '@core/application/withdraw-request/commands/create-investment-redemption/create-investment-redemption.command';
import {
  AccountRequestStatus,
  AccountRequestType,
} from '@persistence/entities/enums';
import {
  HoldingNotFoundError,
  InsufficientHoldingsError,
  DuplicatePendingRequestError,
} from '@core/domain/withdraw-request/errors';
import Decimal from 'decimal.js';
import { TEST_IP } from '../../utils/test-builder';

describe('CreateInvestmentRedemptionHandler', () => {
  let handler: CreateInvestmentRedemptionHandler;
  let repository: any;
  let notification: any;
  let holdingRepository: any;

  const mockHolding = {
    id: 'holding-123',
    accountId: 'ACC-00000001',
    instrumentId: 'INS-001',
    quantity: new Decimal(100),
  };

  const mockCreatedRequest = {
    id: 'wr-new-123',
    accountId: 'ACC-00000001',
    requesterId: 'user-123',
    requestType: AccountRequestType.INVESTMENT_REDEMPTION,
    status: AccountRequestStatus.DRAFT,
    createdAt: new Date('2025-01-15'),
  };

  beforeEach(() => {
    repository = {
      hasPendingRequest: jest.fn(),
      create: jest.fn(),
    };

    notification = {
      notifyRequestCreated: jest.fn(),
    };

    holdingRepository = {
      findById: jest.fn(),
    };

    handler = new CreateInvestmentRedemptionHandler(
      repository,
      notification,
      holdingRepository,
    );
  });

  describe('execute', () => {
    it('should create investment redemption request successfully', async () => {
      const command = new CreateInvestmentRedemptionCommand(
        'ACC-00000001',
        'user-123',
        'holding-123',
        'INS-001',
        'AAPL',
        'Apple Inc.',
        50,
        'partial',
        'SGD',
        new Decimal(5000),
        'user-123',
        TEST_IP,
      );

      holdingRepository.findById.mockResolvedValue(mockHolding);
      repository.hasPendingRequest.mockResolvedValue(false);
      repository.create.mockResolvedValue(mockCreatedRequest);
      notification.notifyRequestCreated.mockResolvedValue(undefined);

      const result = await handler.execute(command);

      expect(result.id).toBe('wr-new-123');
      expect(result.status).toBe(AccountRequestStatus.DRAFT);
      expect(result.message).toBe(
        'Investment redemption request created successfully',
      );
      expect(repository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          accountId: 'ACC-00000001',
          requesterId: 'user-123',
          requestType: AccountRequestType.INVESTMENT_REDEMPTION,
          status: AccountRequestStatus.DRAFT,
          details: expect.objectContaining({
            holdingId: 'holding-123',
            instrumentId: 'INS-001',
            instrumentCode: 'AAPL',
            instrumentName: 'Apple Inc.',
            quantity: 50,
            redemptionType: 'partial',
          }),
        }),
      );
    });

    it('should throw error when holding not found', async () => {
      const command = new CreateInvestmentRedemptionCommand(
        'ACC-00000001',
        'user-123',
        'holding-nonexistent',
        'INS-001',
        'AAPL',
        'Apple Inc.',
        50,
        'partial',
        'SGD',
        new Decimal(5000),
        'user-123',
      );

      holdingRepository.findById.mockResolvedValue(null);

      await expect(handler.execute(command)).rejects.toThrow(
        HoldingNotFoundError,
      );
      expect(repository.create).not.toHaveBeenCalled();
    });

    it('should throw error when holding belongs to different account', async () => {
      const command = new CreateInvestmentRedemptionCommand(
        'ACC-00000002', // Different account
        'user-123',
        'holding-123',
        'INS-001',
        'AAPL',
        'Apple Inc.',
        50,
        'partial',
        'SGD',
        new Decimal(5000),
        'user-123',
      );

      holdingRepository.findById.mockResolvedValue(mockHolding);

      await expect(handler.execute(command)).rejects.toThrow(
        HoldingNotFoundError,
      );
      expect(repository.create).not.toHaveBeenCalled();
    });

    it('should throw error for insufficient holdings', async () => {
      const command = new CreateInvestmentRedemptionCommand(
        'ACC-00000001',
        'user-123',
        'holding-123',
        'INS-001',
        'AAPL',
        'Apple Inc.',
        150, // More than available (100)
        'partial',
        'SGD',
        new Decimal(15000),
        'user-123',
      );

      holdingRepository.findById.mockResolvedValue(mockHolding);

      await expect(handler.execute(command)).rejects.toThrow(
        InsufficientHoldingsError,
      );
      expect(repository.create).not.toHaveBeenCalled();
    });

    it('should throw error when duplicate pending request exists', async () => {
      const command = new CreateInvestmentRedemptionCommand(
        'ACC-00000001',
        'user-123',
        'holding-123',
        'INS-001',
        'AAPL',
        'Apple Inc.',
        50,
        'partial',
        'SGD',
        new Decimal(5000),
        'user-123',
      );

      holdingRepository.findById.mockResolvedValue(mockHolding);
      repository.hasPendingRequest.mockResolvedValue(true);

      await expect(handler.execute(command)).rejects.toThrow(
        DuplicatePendingRequestError,
      );
      expect(repository.create).not.toHaveBeenCalled();
    });

    it('should create full redemption request', async () => {
      const command = new CreateInvestmentRedemptionCommand(
        'ACC-00000001',
        'user-123',
        'holding-123',
        'INS-001',
        'AAPL',
        'Apple Inc.',
        100, // Full amount
        'full',
        'SGD',
        new Decimal(10000),
        'user-123',
      );

      holdingRepository.findById.mockResolvedValue(mockHolding);
      repository.hasPendingRequest.mockResolvedValue(false);
      repository.create.mockResolvedValue(mockCreatedRequest);
      notification.notifyRequestCreated.mockResolvedValue(undefined);

      const result = await handler.execute(command);

      expect(result.id).toBe('wr-new-123');
      expect(repository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          details: expect.objectContaining({
            redemptionType: 'full',
            quantity: 100,
          }),
        }),
      );
    });

    it('should throw error for full redemption with partial quantity', async () => {
      const command = new CreateInvestmentRedemptionCommand(
        'ACC-00000001',
        'user-123',
        'holding-123',
        'INS-001',
        'AAPL',
        'Apple Inc.',
        50, // Partial amount with full redemption type
        'full',
        'SGD',
        new Decimal(5000),
        'user-123',
      );

      holdingRepository.findById.mockResolvedValue(mockHolding);

      await expect(handler.execute(command)).rejects.toThrow();
      expect(repository.create).not.toHaveBeenCalled();
    });

    it('should handle null estimated value', async () => {
      const command = new CreateInvestmentRedemptionCommand(
        'ACC-00000001',
        'user-123',
        'holding-123',
        'INS-001',
        'AAPL',
        'Apple Inc.',
        50,
        'partial',
        'SGD',
        null,
        'user-123',
      );

      holdingRepository.findById.mockResolvedValue(mockHolding);
      repository.hasPendingRequest.mockResolvedValue(false);
      repository.create.mockResolvedValue(mockCreatedRequest);
      notification.notifyRequestCreated.mockResolvedValue(undefined);

      const result = await handler.execute(command);

      expect(result.id).toBe('wr-new-123');
      expect(repository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          amount: undefined,
        }),
      );
    });

    it('should build full redemption details when redemptionType is full and no holdingId', async () => {
      const command = new CreateInvestmentRedemptionCommand(
        'ACC-00000001',
        'user-123',
        null, // no holdingId
        null,
        null,
        null,
        null,
        'full',
        'SGD',
        null,
        'user-123',
        TEST_IP,
      );

      const mockHoldings = [
        {
          id: 'holding-1',
          instrumentId: 'INS-001',
          quantity: new Decimal(50),
        },
        {
          id: 'holding-2',
          instrumentId: 'INS-002',
          quantity: new Decimal(75),
        },
      ];

      holdingRepository.findByAccount = jest
        .fn()
        .mockResolvedValue(mockHoldings);
      repository.hasPendingRequest.mockResolvedValue(false);
      repository.create.mockResolvedValue(mockCreatedRequest);
      notification.notifyRequestCreated.mockResolvedValue(undefined);

      const result = await handler.execute(command);

      expect(result.id).toBe('wr-new-123');
      expect(holdingRepository.findByAccount).toHaveBeenCalledWith(
        'ACC-00000001',
      );
      expect(repository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          details: expect.objectContaining({
            redemptionType: 'full',
            fullPortfolioRedemption: true,
            holdings: [
              { holdingId: 'holding-1', instrumentId: 'INS-001', quantity: 50 },
              { holdingId: 'holding-2', instrumentId: 'INS-002', quantity: 75 },
            ],
          }),
        }),
      );
    });

    it('should throw HoldingNotFoundError for full redemption when no holdings exist', async () => {
      const command = new CreateInvestmentRedemptionCommand(
        'ACC-00000001',
        'user-123',
        null,
        null,
        null,
        null,
        null,
        'full',
        'SGD',
        null,
        'user-123',
        TEST_IP,
      );

      holdingRepository.findByAccount = jest.fn().mockResolvedValue([]);
      repository.hasPendingRequest.mockResolvedValue(false);

      await expect(handler.execute(command)).rejects.toThrow(
        HoldingNotFoundError,
      );
      expect(repository.create).not.toHaveBeenCalled();
    });

    it('should throw HoldingNotFoundError for full redemption when holdings are null', async () => {
      const command = new CreateInvestmentRedemptionCommand(
        'ACC-00000001',
        'user-123',
        null,
        null,
        null,
        null,
        null,
        'full',
        'SGD',
        null,
        'user-123',
        TEST_IP,
      );

      holdingRepository.findByAccount = jest.fn().mockResolvedValue(null);
      repository.hasPendingRequest.mockResolvedValue(false);

      await expect(handler.execute(command)).rejects.toThrow(
        HoldingNotFoundError,
      );
      expect(repository.create).not.toHaveBeenCalled();
    });

    it('should handle holdings with null quantity in full redemption', async () => {
      const command = new CreateInvestmentRedemptionCommand(
        'ACC-00000001',
        'user-123',
        null,
        null,
        null,
        null,
        null,
        'full',
        'SGD',
        null,
        'user-123',
        TEST_IP,
      );

      const mockHoldings = [
        {
          id: 'holding-1',
          instrumentId: 'INS-001',
          quantity: null,
        },
      ];

      holdingRepository.findByAccount = jest
        .fn()
        .mockResolvedValue(mockHoldings);
      repository.hasPendingRequest.mockResolvedValue(false);
      repository.create.mockResolvedValue(mockCreatedRequest);
      notification.notifyRequestCreated.mockResolvedValue(undefined);

      await handler.execute(command);

      expect(repository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          details: expect.objectContaining({
            holdings: [
              { holdingId: 'holding-1', instrumentId: 'INS-001', quantity: 0 },
            ],
          }),
        }),
      );
    });

    it('should use buildSingleHoldingDetails when redemptionType is full but holdingId is provided', async () => {
      const command = new CreateInvestmentRedemptionCommand(
        'ACC-00000001',
        'user-123',
        'holding-123', // holdingId provided even though full
        'INS-001',
        'AAPL',
        'Apple Inc.',
        100,
        'full',
        'SGD',
        new Decimal(10000),
        'user-123',
        TEST_IP,
      );

      holdingRepository.findById.mockResolvedValue(mockHolding);
      repository.hasPendingRequest.mockResolvedValue(false);
      repository.create.mockResolvedValue(mockCreatedRequest);
      notification.notifyRequestCreated.mockResolvedValue(undefined);

      const result = await handler.execute(command);

      expect(holdingRepository.findById).toHaveBeenCalledWith('holding-123');
      expect(result.id).toBe('wr-new-123');
    });

    it('should send notification after creating request', async () => {
      const command = new CreateInvestmentRedemptionCommand(
        'ACC-00000001',
        'user-123',
        'holding-123',
        'INS-001',
        'AAPL',
        'Apple Inc.',
        50,
        'partial',
        'SGD',
        new Decimal(5000),
        'user-123',
        TEST_IP,
      );

      holdingRepository.findById.mockResolvedValue(mockHolding);
      repository.hasPendingRequest.mockResolvedValue(false);
      repository.create.mockResolvedValue(mockCreatedRequest);
      notification.notifyRequestCreated.mockResolvedValue(undefined);

      await handler.execute(command);

      expect(notification.notifyRequestCreated).toHaveBeenCalledWith(
        mockCreatedRequest,
      );
    });

    it('should handle holding with null quantity', async () => {
      const command = new CreateInvestmentRedemptionCommand(
        'ACC-00000001',
        'user-123',
        'holding-123',
        'INS-001',
        'AAPL',
        'Apple Inc.',
        10,
        'partial',
        'SGD',
        new Decimal(1000),
        'user-123',
      );

      const holdingWithNullQuantity = {
        ...mockHolding,
        quantity: null,
      };

      holdingRepository.findById.mockResolvedValue(holdingWithNullQuantity);

      await expect(handler.execute(command)).rejects.toThrow(
        InsufficientHoldingsError,
      );
      expect(repository.create).not.toHaveBeenCalled();
    });
  });
});
