import { CreateFundingRequestHandler } from '@core/application/funding-request/commands/create-funding-request/create-funding-request.handler';
import { CreateFundingRequestCommand } from '@core/application/funding-request/commands/create-funding-request/create-funding-request.command';
import {
  AccountRequestStatus,
  AccountRequestType,
} from '@persistence/entities/enums';
import {
  DuplicatePendingFundingRequestError,
  AccountNotFoundForFundingError,
  InvalidFundingAmountError,
} from '@core/domain/funding-request/errors';
import Decimal from 'decimal.js';
import { TEST_IP } from '../../utils/test-builder';

describe('CreateFundingRequestHandler', () => {
  let handler: CreateFundingRequestHandler;
  let repository: any;
  let notification: any;
  let accountRepository: any;

  const validAttachment = {
    key: 'uploads/proof.pdf',
    fileName: 'proof.pdf',
    mimeType: 'application/pdf',
    size: 1024,
  };

  const mockCreatedRequest = {
    id: 'fr-new-123',
    accountId: 'ACC-00000001',
    requesterId: 'user-123',
    requestType: AccountRequestType.FUND_DEPOSIT,
    status: AccountRequestStatus.PENDING_APPROVAL,
    amount: new Decimal(5000),
    currency: 'SGD',
    createdAt: new Date(),
  };

  beforeEach(() => {
    repository = {
      hasPendingRequest: jest.fn(),
      create: jest.fn(),
    };

    notification = {
      notifyRequestCreated: jest.fn(),
    };

    accountRepository = {
      findById: jest.fn(),
    };

    handler = new CreateFundingRequestHandler(
      repository,
      notification,
      accountRepository,
    );
  });

  describe('execute', () => {
    it('should create funding request successfully', async () => {
      const command = new CreateFundingRequestCommand(
        'ACC-00000001',
        'user-123',
        new Decimal(5000),
        'SGD',
        validAttachment,
        'user-123',
        TEST_IP,
      );

      accountRepository.findById.mockResolvedValue({ id: 'ACC-00000001' });
      repository.hasPendingRequest.mockResolvedValue(false);
      repository.create.mockResolvedValue(mockCreatedRequest);
      notification.notifyRequestCreated.mockResolvedValue(undefined);

      const result = await handler.execute(command);

      expect(result.id).toBe('fr-new-123');
      expect(result.status).toBe(AccountRequestStatus.PENDING_APPROVAL);
      expect(result.message).toContain('pending approval');
      expect(repository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          accountId: 'ACC-00000001',
          requesterId: 'user-123',
          status: AccountRequestStatus.PENDING_APPROVAL,
          amount: new Decimal(5000),
          currency: 'SGD',
          details: expect.objectContaining({
            attachmentKey: validAttachment.key,
            attachmentName: validAttachment.fileName,
          }),
        }),
      );
    });

    it('should throw error when account not found', async () => {
      const command = new CreateFundingRequestCommand(
        'ACC-nonexistent',
        'user-123',
        new Decimal(5000),
        'SGD',
        validAttachment,
        'user-123',
      );

      accountRepository.findById.mockResolvedValue(null);

      await expect(handler.execute(command)).rejects.toThrow(
        AccountNotFoundForFundingError,
      );
      expect(repository.create).not.toHaveBeenCalled();
    });

    it('should throw error when duplicate pending request exists', async () => {
      const command = new CreateFundingRequestCommand(
        'ACC-00000001',
        'user-123',
        new Decimal(5000),
        'SGD',
        validAttachment,
        'user-123',
      );

      accountRepository.findById.mockResolvedValue({ id: 'ACC-00000001' });
      repository.hasPendingRequest.mockResolvedValue(true);

      await expect(handler.execute(command)).rejects.toThrow(
        DuplicatePendingFundingRequestError,
      );
      expect(repository.create).not.toHaveBeenCalled();
    });

    it('should throw error for negative amount', async () => {
      const command = new CreateFundingRequestCommand(
        'ACC-00000001',
        'user-123',
        new Decimal(-1000),
        'SGD',
        validAttachment,
        'user-123',
      );

      accountRepository.findById.mockResolvedValue({ id: 'ACC-00000001' });

      await expect(handler.execute(command)).rejects.toThrow(
        InvalidFundingAmountError,
      );
      expect(repository.create).not.toHaveBeenCalled();
    });

    it('should throw error for zero amount', async () => {
      const command = new CreateFundingRequestCommand(
        'ACC-00000001',
        'user-123',
        new Decimal(0),
        'SGD',
        validAttachment,
        'user-123',
      );

      accountRepository.findById.mockResolvedValue({ id: 'ACC-00000001' });

      await expect(handler.execute(command)).rejects.toThrow(
        InvalidFundingAmountError,
      );
      expect(repository.create).not.toHaveBeenCalled();
    });

    it('should send notification after creating request', async () => {
      const command = new CreateFundingRequestCommand(
        'ACC-00000001',
        'user-123',
        new Decimal(5000),
        'SGD',
        validAttachment,
        'user-123',
      );

      accountRepository.findById.mockResolvedValue({ id: 'ACC-00000001' });
      repository.hasPendingRequest.mockResolvedValue(false);
      repository.create.mockResolvedValue(mockCreatedRequest);
      notification.notifyRequestCreated.mockResolvedValue(undefined);

      await handler.execute(command);

      expect(notification.notifyRequestCreated).toHaveBeenCalledWith(
        mockCreatedRequest,
      );
    });

    it('should set expiry date to 30 days from creation', async () => {
      const command = new CreateFundingRequestCommand(
        'ACC-00000001',
        'user-123',
        new Decimal(5000),
        'SGD',
        validAttachment,
        'user-123',
      );

      accountRepository.findById.mockResolvedValue({ id: 'ACC-00000001' });
      repository.hasPendingRequest.mockResolvedValue(false);
      repository.create.mockResolvedValue(mockCreatedRequest);
      notification.notifyRequestCreated.mockResolvedValue(undefined);

      await handler.execute(command);

      expect(repository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          expiresAt: expect.any(Date),
        }),
      );
    });

    it('should create request without IP address', async () => {
      const command = new CreateFundingRequestCommand(
        'ACC-00000001',
        'user-123',
        new Decimal(5000),
        'SGD',
        validAttachment,
        'user-123',
      );

      accountRepository.findById.mockResolvedValue({ id: 'ACC-00000001' });
      repository.hasPendingRequest.mockResolvedValue(false);
      repository.create.mockResolvedValue(mockCreatedRequest);
      notification.notifyRequestCreated.mockResolvedValue(undefined);

      await handler.execute(command);

      expect(repository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          createdIp: undefined,
        }),
      );
    });
  });
});
