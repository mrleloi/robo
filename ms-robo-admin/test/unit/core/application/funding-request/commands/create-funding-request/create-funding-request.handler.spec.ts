import { CreateFundingRequestHandler } from '@core/application/funding-request/commands/create-funding-request/create-funding-request.handler';
import { CreateFundingRequestCommand } from '@core/application/funding-request/commands/create-funding-request/create-funding-request.command';
import { FundingRequestRepositoryPort } from '@core/application/funding-request/ports/funding-request-repository.port';
import { FundingNotificationPort } from '@core/application/funding-request/ports/notification.port';
import { AccountRepository } from '@persistence/repositories';
import {
  AccountRequestStatus,
  AccountRequestType,
} from '@persistence/entities/enums';
import {
  AccountNotFoundForFundingError,
  DuplicatePendingFundingRequestError,
  InvalidFundingAmountError,
} from '@core/domain/funding-request/errors';
import { Decimal } from 'decimal.js';
import {
  createMockFundingRequestRepository,
  createMockFundingNotificationPort,
} from '@test/helpers';
import { TEST_IPS } from '@test/fixtures/test-credentials';

describe('CreateFundingRequestHandler', () => {
  let handler: CreateFundingRequestHandler;
  let repository: jest.Mocked<FundingRequestRepositoryPort>;
  let notification: jest.Mocked<FundingNotificationPort>;
  let accountRepository: jest.Mocked<AccountRepository>;

  const mockAccount = {
    id: 'ACC-00000001',
    name: 'Test Account',
  };

  const mockCreatedRequest = {
    id: 'REQ-00000001',
    accountId: 'ACC-00000001',
    requesterId: 'USR-00000001',
    requestDate: new Date(),
    status: AccountRequestStatus.PENDING_APPROVAL,
    requestType: AccountRequestType.FUND_DEPOSIT,
    amount: new Decimal(10000),
    currency: 'SGD',
    details: {
      attachmentKey: 'funding-requests/USR-00000001/proof.pdf',
      attachmentName: 'proof.pdf',
      attachmentType: 'application/pdf',
      attachmentSize: 1024,
    },
    createdAt: new Date(),
  };

  beforeEach(() => {
    repository = createMockFundingRequestRepository();
    notification = createMockFundingNotificationPort();

    accountRepository = {
      findById: jest.fn(),
    } as any;

    handler = new CreateFundingRequestHandler(
      repository,
      notification,
      accountRepository,
    );
  });

  describe('execute', () => {
    it('should create funding request successfully with valid data', async () => {
      // Arrange
      const command = new CreateFundingRequestCommand(
        'ACC-00000001',
        'USR-00000001',
        new Decimal(10000),
        'SGD',
        {
          key: 'funding-requests/USR-00000001/proof.pdf',
          fileName: 'proof.pdf',
          mimeType: 'application/pdf',
          size: 1024,
        },
        'testuser',
        '192.168.1.1',
      );

      accountRepository.findById.mockResolvedValue(mockAccount as any);
      repository.hasPendingRequest.mockResolvedValue(false);
      repository.create.mockResolvedValue(mockCreatedRequest as any);

      // Act
      const result = await handler.execute(command);

      // Assert
      expect(result).toBeDefined();
      expect(result.id).toBe('REQ-00000001');
      expect(result.message).toContain('successfully');
    });

    it('should set status to PENDING_APPROVAL', async () => {
      // Arrange
      const command = new CreateFundingRequestCommand(
        'ACC-00000001',
        'USR-00000001',
        new Decimal(10000),
        'SGD',
        {
          key: 'funding-requests/USR-00000001/proof.pdf',
          fileName: 'proof.pdf',
          mimeType: 'application/pdf',
          size: 1024,
        },
        'testuser',
      );

      accountRepository.findById.mockResolvedValue(mockAccount as any);
      repository.hasPendingRequest.mockResolvedValue(false);
      repository.create.mockResolvedValue(mockCreatedRequest as any);

      // Act
      const result = await handler.execute(command);

      // Assert
      expect(result.status).toBe(AccountRequestStatus.PENDING_APPROVAL);
      expect(repository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          status: AccountRequestStatus.PENDING_APPROVAL,
        }),
      );
    });

    it('should call notification.notifyRequestCreated', async () => {
      // Arrange
      const command = new CreateFundingRequestCommand(
        'ACC-00000001',
        'USR-00000001',
        new Decimal(10000),
        'SGD',
        {
          key: 'funding-requests/USR-00000001/proof.pdf',
          fileName: 'proof.pdf',
          mimeType: 'application/pdf',
          size: 1024,
        },
        'testuser',
      );

      accountRepository.findById.mockResolvedValue(mockAccount as any);
      repository.hasPendingRequest.mockResolvedValue(false);
      repository.create.mockResolvedValue(mockCreatedRequest as any);

      // Act
      await handler.execute(command);

      // Assert
      expect(notification.notifyRequestCreated).toHaveBeenCalledWith(
        mockCreatedRequest,
      );
    });

    it('should throw AccountNotFoundForFundingError when account does not exist', async () => {
      // Arrange
      const command = new CreateFundingRequestCommand(
        'ACC-NONEXISTENT',
        'USR-00000001',
        new Decimal(10000),
        'SGD',
        {
          key: 'funding-requests/USR-00000001/proof.pdf',
          fileName: 'proof.pdf',
          mimeType: 'application/pdf',
          size: 1024,
        },
        'testuser',
      );

      accountRepository.findById.mockResolvedValue(null);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(
        AccountNotFoundForFundingError,
      );
      expect(repository.create).not.toHaveBeenCalled();
      expect(notification.notifyRequestCreated).not.toHaveBeenCalled();
    });

    it('should throw InvalidFundingAmountError for invalid amount', async () => {
      // Arrange
      const command = new CreateFundingRequestCommand(
        'ACC-00000001',
        'USR-00000001',
        new Decimal(-100), // Invalid negative amount
        'SGD',
        {
          key: 'funding-requests/USR-00000001/proof.pdf',
          fileName: 'proof.pdf',
          mimeType: 'application/pdf',
          size: 1024,
        },
        'testuser',
      );

      accountRepository.findById.mockResolvedValue(mockAccount as any);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(
        InvalidFundingAmountError,
      );
      expect(repository.create).not.toHaveBeenCalled();
    });

    it('should throw InvalidFundingAmountError for zero amount', async () => {
      // Arrange
      const command = new CreateFundingRequestCommand(
        'ACC-00000001',
        'USR-00000001',
        new Decimal(0),
        'SGD',
        {
          key: 'funding-requests/USR-00000001/proof.pdf',
          fileName: 'proof.pdf',
          mimeType: 'application/pdf',
          size: 1024,
        },
        'testuser',
      );

      accountRepository.findById.mockResolvedValue(mockAccount as any);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(
        InvalidFundingAmountError,
      );
    });

    it('should throw DuplicatePendingFundingRequestError when pending request exists', async () => {
      // Arrange
      const command = new CreateFundingRequestCommand(
        'ACC-00000001',
        'USR-00000001',
        new Decimal(10000),
        'SGD',
        {
          key: 'funding-requests/USR-00000001/proof.pdf',
          fileName: 'proof.pdf',
          mimeType: 'application/pdf',
          size: 1024,
        },
        'testuser',
      );

      accountRepository.findById.mockResolvedValue(mockAccount as any);
      repository.hasPendingRequest.mockResolvedValue(true);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(
        DuplicatePendingFundingRequestError,
      );
      expect(repository.create).not.toHaveBeenCalled();
    });

    it('should pass correct data to repository.create', async () => {
      // Arrange
      const command = new CreateFundingRequestCommand(
        'ACC-00000001',
        'USR-00000001',
        new Decimal(25000),
        'USD',
        {
          key: 'funding-requests/USR-00000001/transfer.png',
          fileName: 'transfer.png',
          mimeType: 'image/png',
          size: 2048,
        },
        'testuser',
        TEST_IPS.DEFAULT,
      );

      accountRepository.findById.mockResolvedValue(mockAccount as any);
      repository.hasPendingRequest.mockResolvedValue(false);
      repository.create.mockResolvedValue(mockCreatedRequest as any);

      // Act
      await handler.execute(command);

      // Assert
      expect(repository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          accountId: 'ACC-00000001',
          requesterId: 'USR-00000001',
          status: AccountRequestStatus.PENDING_APPROVAL,
          amount: new Decimal(25000),
          currency: 'USD',
          details: {
            attachmentKey: 'funding-requests/USR-00000001/transfer.png',
            attachmentName: 'transfer.png',
            attachmentType: 'image/png',
            attachmentSize: 2048,
          },
          createdBy: 'testuser',
          createdIp: TEST_IPS.DEFAULT,
        }),
      );
    });

    it('should set expiry date 30 days from now', async () => {
      // Arrange
      const command = new CreateFundingRequestCommand(
        'ACC-00000001',
        'USR-00000001',
        new Decimal(10000),
        'SGD',
        {
          key: 'funding-requests/USR-00000001/proof.pdf',
          fileName: 'proof.pdf',
          mimeType: 'application/pdf',
          size: 1024,
        },
        'testuser',
      );

      accountRepository.findById.mockResolvedValue(mockAccount as any);
      repository.hasPendingRequest.mockResolvedValue(false);
      repository.create.mockResolvedValue(mockCreatedRequest as any);

      const beforeExecution = new Date();

      // Act
      await handler.execute(command);

      const afterExecution = new Date();

      // Assert
      const createCall = repository.create.mock.calls[0][0];
      expect(createCall.expiresAt).toBeDefined();

      // Check that expiresAt is approximately 30 days from now
      const expectedMinExpiry = new Date(beforeExecution);
      expectedMinExpiry.setDate(expectedMinExpiry.getDate() + 30);

      const expectedMaxExpiry = new Date(afterExecution);
      expectedMaxExpiry.setDate(expectedMaxExpiry.getDate() + 30);

      const expiresAt = createCall.expiresAt!;
      expect(expiresAt.getTime()).toBeGreaterThanOrEqual(
        expectedMinExpiry.getTime() - 1000,
      );
      expect(expiresAt.getTime()).toBeLessThanOrEqual(
        expectedMaxExpiry.getTime() + 1000,
      );
    });
  });
});
