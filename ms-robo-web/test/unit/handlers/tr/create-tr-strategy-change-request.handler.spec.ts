import { ForbiddenException } from '@nestjs/common';
import { CreateTrStrategyChangeRequestHandler } from '@core/application/tr/commands/create-tr-strategy-change-request/create-tr-strategy-change-request.handler';
import { CreateTrStrategyChangeRequestCommand } from '@core/application/tr/commands/create-tr-strategy-change-request/create-tr-strategy-change-request.command';
import { DuplicatePendingRequestError } from '@core/domain/portfolio-request/errors';
import {
  AccountRequestStatus,
  AccountRequestType,
} from '@infrastructure/persistence/entities/enums/account-request.enum';
import { TestBuilder, TEST_IP } from '../../utils/test-builder';

describe('CreateTrStrategyChangeRequestHandler', () => {
  let handler: CreateTrStrategyChangeRequestHandler;
  let portfolioRequestRepository: any;
  let portfolioRepository: any;
  let notificationPort: any;
  let trAccessService: any;
  let submissionRepository: any;
  let userRepository: any;
  let clientRepository: any;
  let clientAccountRepository: any;
  let logger: any;

  const trUserId = 'tr-user-1';
  const targetUserId = 'target-user-1';
  const companyId = 'company-1';
  const currentPortfolioId = 'ptf-current';

  beforeEach(() => {
    portfolioRequestRepository = {
      hasPendingRequest: jest.fn(),
      create: jest.fn(),
    };
    portfolioRepository = {
      findById: jest.fn(),
      findModelPortfolioByCompanyAndRiskLevel: jest.fn(),
    };
    notificationPort = {
      notifyPendingUserConfirmation: jest.fn(),
    };
    trAccessService = {
      validateTrManagesClient: jest.fn(),
    };
    submissionRepository = {
      findByUser: jest.fn(),
    };
    userRepository = {
      findById: jest.fn(),
    };
    clientRepository = {
      findByUser: jest.fn(),
    };
    clientAccountRepository = {
      findByClient: jest.fn(),
    };
    logger = {
      info: jest.fn(),
      warn: jest.fn(),
      error: jest.fn(),
      setContext: jest.fn(),
    };

    handler = new CreateTrStrategyChangeRequestHandler(
      portfolioRequestRepository,
      portfolioRepository,
      notificationPort,
      trAccessService,
      submissionRepository,
      userRepository,
      clientRepository,
      clientAccountRepository,
      logger,
    );
  });

  const setupHappyPath = (submissionMatch = true) => {
    trAccessService.validateTrManagesClient.mockResolvedValue(undefined);
    portfolioRepository.findById.mockResolvedValue(
      TestBuilder.createPortfolio({ id: currentPortfolioId, riskLevel: 'low' }),
    );
    userRepository.findById.mockResolvedValue(
      TestBuilder.createUser({ id: targetUserId, companyId }),
    );
    portfolioRepository.findModelPortfolioByCompanyAndRiskLevel.mockResolvedValue(
      TestBuilder.createPortfolio({ id: 'model-ptf-high', riskLevel: 'high' }),
    );

    if (submissionMatch) {
      submissionRepository.findByUser.mockResolvedValue([
        { portfolioId: currentPortfolioId, accountId: 'acc-1' },
      ]);
    } else {
      submissionRepository.findByUser.mockResolvedValue([]);
    }

    portfolioRequestRepository.hasPendingRequest.mockResolvedValue(false);
    portfolioRequestRepository.create.mockResolvedValue(
      TestBuilder.createPortfolioRequest({
        id: 'req-1',
        status: AccountRequestStatus.PENDING_USER_CONFIRMATION,
      }),
    );
    notificationPort.notifyPendingUserConfirmation.mockResolvedValue(undefined);
  };

  describe('execute', () => {
    it('should create strategy change request successfully', async () => {
      setupHappyPath();

      const command = new CreateTrStrategyChangeRequestCommand(
        trUserId,
        targetUserId,
        currentPortfolioId,
        'high',
        'tr-user',
        TEST_IP,
      );

      const result = await handler.execute(command);

      expect(result.requestId).toBe('req-1');
      expect(result.targetUserId).toBe(targetUserId);
      expect(result.currentRiskLevel).toBe('low');
      expect(result.suggestedRiskLevel).toBe('high');
      expect(result.status).toBe(
        AccountRequestStatus.PENDING_USER_CONFIRMATION,
      );
      expect(trAccessService.validateTrManagesClient).toHaveBeenCalledWith(
        trUserId,
        targetUserId,
      );
      expect(portfolioRequestRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          accountId: 'acc-1',
          requesterId: trUserId,
          requestType: AccountRequestType.PORTFOLIO_CHANGE,
          status: AccountRequestStatus.PENDING_USER_CONFIRMATION,
        }),
      );
    });

    it('should throw when TR does not manage client', async () => {
      trAccessService.validateTrManagesClient.mockRejectedValue(
        new ForbiddenException(
          "You do not have permission to access this client's data",
        ),
      );

      const command = new CreateTrStrategyChangeRequestCommand(
        trUserId,
        targetUserId,
        currentPortfolioId,
        'high',
        'tr-user',
      );

      await expect(handler.execute(command)).rejects.toThrow(
        ForbiddenException,
      );
    });

    it('should throw when current portfolio not found', async () => {
      trAccessService.validateTrManagesClient.mockResolvedValue(undefined);
      portfolioRepository.findById.mockResolvedValue(null);

      const command = new CreateTrStrategyChangeRequestCommand(
        trUserId,
        targetUserId,
        currentPortfolioId,
        'high',
        'tr-user',
      );

      await expect(handler.execute(command)).rejects.toThrow(
        `Portfolio ${currentPortfolioId} not found`,
      );
    });

    it('should throw when no model portfolio found', async () => {
      trAccessService.validateTrManagesClient.mockResolvedValue(undefined);
      portfolioRepository.findById.mockResolvedValue(
        TestBuilder.createPortfolio({
          id: currentPortfolioId,
          riskLevel: 'low',
        }),
      );
      userRepository.findById.mockResolvedValue(
        TestBuilder.createUser({ id: targetUserId, companyId }),
      );
      portfolioRepository.findModelPortfolioByCompanyAndRiskLevel.mockResolvedValue(
        null,
      );

      const command = new CreateTrStrategyChangeRequestCommand(
        trUserId,
        targetUserId,
        currentPortfolioId,
        'high',
        'tr-user',
      );

      await expect(handler.execute(command)).rejects.toThrow(
        `No model portfolio found for company ${companyId}`,
      );
    });

    it('should throw DuplicatePendingRequestError when pending request exists', async () => {
      trAccessService.validateTrManagesClient.mockResolvedValue(undefined);
      portfolioRepository.findById.mockResolvedValue(
        TestBuilder.createPortfolio({
          id: currentPortfolioId,
          riskLevel: 'low',
        }),
      );
      userRepository.findById.mockResolvedValue(
        TestBuilder.createUser({ id: targetUserId, companyId }),
      );
      portfolioRepository.findModelPortfolioByCompanyAndRiskLevel.mockResolvedValue(
        TestBuilder.createPortfolio({
          id: 'model-ptf-high',
          riskLevel: 'high',
        }),
      );
      submissionRepository.findByUser.mockResolvedValue([
        { portfolioId: currentPortfolioId, accountId: 'acc-1' },
      ]);
      portfolioRequestRepository.hasPendingRequest.mockResolvedValue(true);

      const command = new CreateTrStrategyChangeRequestCommand(
        trUserId,
        targetUserId,
        currentPortfolioId,
        'high',
        'tr-user',
      );

      await expect(handler.execute(command)).rejects.toThrow(
        DuplicatePendingRequestError,
      );
    });

    it('should find accountId via submission match', async () => {
      setupHappyPath(true);

      const command = new CreateTrStrategyChangeRequestCommand(
        trUserId,
        targetUserId,
        currentPortfolioId,
        'high',
        'tr-user',
      );

      await handler.execute(command);

      expect(submissionRepository.findByUser).toHaveBeenCalledWith(
        targetUserId,
      );
      expect(portfolioRequestRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({ accountId: 'acc-1' }),
      );
      // Should not use client fallback
      expect(clientRepository.findByUser).not.toHaveBeenCalled();
    });

    it('should find accountId via client account fallback', async () => {
      setupHappyPath(false);
      clientRepository.findByUser.mockResolvedValue({ id: 'client-1' });
      clientAccountRepository.findByClient.mockResolvedValue([
        { accountId: 'acc-fallback', account: { deletedAt: null } },
      ]);

      const command = new CreateTrStrategyChangeRequestCommand(
        trUserId,
        targetUserId,
        currentPortfolioId,
        'high',
        'tr-user',
      );

      await handler.execute(command);

      expect(clientRepository.findByUser).toHaveBeenCalledWith(targetUserId);
      expect(clientAccountRepository.findByClient).toHaveBeenCalledWith(
        'client-1',
      );
      expect(portfolioRequestRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({ accountId: 'acc-fallback' }),
      );
    });

    it('should throw when no account found', async () => {
      setupHappyPath(false);
      clientRepository.findByUser.mockResolvedValue({ id: 'client-1' });
      clientAccountRepository.findByClient.mockResolvedValue([]);

      const command = new CreateTrStrategyChangeRequestCommand(
        trUserId,
        targetUserId,
        currentPortfolioId,
        'high',
        'tr-user',
      );

      await expect(handler.execute(command)).rejects.toThrow(
        `No account found for user ${targetUserId}`,
      );
    });

    it('should throw when no client found', async () => {
      setupHappyPath(false);
      clientRepository.findByUser.mockResolvedValue(null);

      const command = new CreateTrStrategyChangeRequestCommand(
        trUserId,
        targetUserId,
        currentPortfolioId,
        'high',
        'tr-user',
      );

      await expect(handler.execute(command)).rejects.toThrow(
        `No client found for user ${targetUserId}`,
      );
    });

    it('should throw when user not found', async () => {
      trAccessService.validateTrManagesClient.mockResolvedValue(undefined);
      portfolioRepository.findById.mockResolvedValue(
        TestBuilder.createPortfolio({
          id: currentPortfolioId,
          riskLevel: 'low',
        }),
      );
      userRepository.findById.mockResolvedValue(null);

      const command = new CreateTrStrategyChangeRequestCommand(
        trUserId,
        targetUserId,
        currentPortfolioId,
        'high',
        'tr-user',
      );

      await expect(handler.execute(command)).rejects.toThrow(
        `User ${targetUserId} not found`,
      );
    });

    it('should continue when notification fails', async () => {
      setupHappyPath();
      notificationPort.notifyPendingUserConfirmation.mockRejectedValue(
        new Error('Notification service unavailable'),
      );

      const command = new CreateTrStrategyChangeRequestCommand(
        trUserId,
        targetUserId,
        currentPortfolioId,
        'high',
        'tr-user',
        TEST_IP,
      );

      const result = await handler.execute(command);

      expect(result.requestId).toBe('req-1');
      expect(logger.warn).toHaveBeenCalledWith(
        expect.objectContaining({ requestId: 'req-1' }),
        'Failed to send notification, continuing',
      );
    });
  });
});
