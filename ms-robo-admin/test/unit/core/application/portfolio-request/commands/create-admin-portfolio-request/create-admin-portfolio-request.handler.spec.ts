import { CreateAdminPortfolioRequestHandler } from '@core/application/portfolio-request/commands/create-admin-portfolio-request/create-admin-portfolio-request.handler';
import { CreateAdminPortfolioRequestCommand } from '@core/application/portfolio-request/commands/create-admin-portfolio-request/create-admin-portfolio-request.command';
import {
  AccountRequestStatus,
  AccountRequestType,
} from '@persistence/entities/enums';
import {
  PortfolioNotFoundError,
  PortfolioNotPrimaryError,
  DuplicatePendingRequestError,
  NoPortfolioChangeRequiredError,
  InvalidRiskProfileError,
} from '@core/domain/portfolio-request/errors';
import type { PortfolioRequestRepositoryPort } from '@core/application/portfolio-request/ports/portfolio-request-repository.port';
import type { PortfolioPort } from '@core/application/portfolio-request/ports/portfolio.port';
import type { PortfolioRequestNotificationPort } from '@core/application/portfolio-request/ports/notification.port';
import type { AccountRepository } from '@persistence/repositories/abstracts/account.repository';
import {
  createMockPortfolioRequestRepository,
  createMockPortfolioRepository,
  createMockPortfolioRequestNotificationPort,
  createMockAccountRepository,
} from '@test/helpers';

describe('CreateAdminPortfolioRequestHandler', () => {
  let handler: CreateAdminPortfolioRequestHandler;
  let portfolioRequestRepository: jest.Mocked<PortfolioRequestRepositoryPort>;
  let portfolioRepository: jest.Mocked<PortfolioPort>;
  let accountRepository: jest.Mocked<AccountRepository>;
  let notificationPort: jest.Mocked<PortfolioRequestNotificationPort>;

  const mockCurrentPortfolio = {
    id: 'PTF-00000002',
    name: 'Balanced Portfolio',
    riskLevel: 'medium',
    companyId: 'CMP-00000001',
    isPrimary: true,
    userId: 'USR-00000002',
    createdAt: new Date(),
  };

  const mockSuggestedPortfolio = {
    id: 'PTF-00000001',
    name: 'Aggressive Portfolio',
    riskLevel: 'high',
    companyId: 'CMP-00000001',
    isPrimary: false,
    createdAt: new Date(),
  };

  const mockAccount = {
    id: 'ACC-00000001',
    userId: 'USR-00000002',
  };

  const mockRequest = {
    id: 'REQ-00000001',
    accountId: 'ACC-00000001',
    requesterId: 'USR-00000001',
    requestType: AccountRequestType.PORTFOLIO_CHANGE,
    status: AccountRequestStatus.PENDING_USER_CONFIRMATION,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(() => {
    portfolioRequestRepository = createMockPortfolioRequestRepository();
    portfolioRepository = createMockPortfolioRepository();
    accountRepository = createMockAccountRepository();
    notificationPort = createMockPortfolioRequestNotificationPort();

    handler = new CreateAdminPortfolioRequestHandler(
      portfolioRequestRepository,
      portfolioRepository,
      accountRepository,
      notificationPort,
    );
  });

  function setupSuccessfulMocks(overrides?: {
    currentPortfolio?: any;
    suggestedPortfolio?: any;
    hasPending?: boolean;
  }): void {
    portfolioRepository.findById.mockResolvedValue(
      'currentPortfolio' in (overrides ?? {})
        ? overrides!.currentPortfolio
        : (mockCurrentPortfolio as any),
    );
    accountRepository.findDefaultByUserId.mockResolvedValue(mockAccount as any);
    portfolioRepository.findModelPortfolioByCompanyAndRiskLevel.mockResolvedValue(
      'suggestedPortfolio' in (overrides ?? {})
        ? overrides!.suggestedPortfolio
        : (mockSuggestedPortfolio as any),
    );
    portfolioRequestRepository.hasPendingRequest.mockResolvedValue(
      overrides?.hasPending ?? false,
    );
    portfolioRequestRepository.create.mockResolvedValue(mockRequest as any);
  }

  describe('execute', () => {
    it('should create admin portfolio request successfully', async () => {
      // Arrange
      const command = new CreateAdminPortfolioRequestCommand(
        'USR-00000001', // admin
        'USR-00000002', // target user
        'PTF-00000002', // current portfolio
        undefined, // suggestedPortfolioId
        'high', // suggestedRiskLevel
        'Risk profile update needed',
        'admin',
        '192.168.1.1',
      );

      setupSuccessfulMocks();

      // Act
      const result = await handler.execute(command);

      // Assert
      expect(result).toBeDefined();
      expect(result.awaitingUserConfirmation).toBe(true);
    });

    it('should resolve accountId from portfolio owner', async () => {
      // Arrange
      const command = new CreateAdminPortfolioRequestCommand(
        'USR-00000001',
        'USR-00000002',
        'PTF-00000002',
        undefined,
        'high',
        'Reason',
        'admin',
      );

      setupSuccessfulMocks();

      // Act
      await handler.execute(command);

      // Assert - accountId resolved from account repository
      expect(portfolioRequestRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          accountId: 'ACC-00000001',
        }),
      );
    });

    it('should throw PortfolioNotFoundError when current portfolio does not exist', async () => {
      const command = new CreateAdminPortfolioRequestCommand(
        'USR-00000001',
        'USR-00000002',
        'PTF-99999999',
        undefined,
        'high',
        'Reason',
        'admin',
      );

      portfolioRepository.findById.mockResolvedValue(null);

      await expect(handler.execute(command)).rejects.toThrow(
        PortfolioNotFoundError,
      );
    });

    it('should throw PortfolioNotPrimaryError when portfolio is not primary', async () => {
      const command = new CreateAdminPortfolioRequestCommand(
        'USR-00000001',
        'USR-00000002',
        'PTF-00000002',
        undefined,
        'high',
        'Reason',
        'admin',
      );

      portfolioRepository.findById.mockResolvedValue({
        ...mockCurrentPortfolio,
        isPrimary: false,
      } as any);

      await expect(handler.execute(command)).rejects.toThrow(
        PortfolioNotPrimaryError,
      );
    });

    it('should throw NoPortfolioChangeRequiredError when same portfolio is requested', async () => {
      const command = new CreateAdminPortfolioRequestCommand(
        'USR-00000001',
        'USR-00000002',
        'PTF-00000002', // current portfolio
        undefined,
        'medium', // same risk level -> will find same portfolio
        'Reason',
        'admin',
      );

      setupSuccessfulMocks({
        suggestedPortfolio: { ...mockCurrentPortfolio } as any,
      });

      await expect(handler.execute(command)).rejects.toThrow(
        NoPortfolioChangeRequiredError,
      );
    });

    it('should throw PortfolioNotFoundError when suggested portfolio does not exist', async () => {
      const command = new CreateAdminPortfolioRequestCommand(
        'USR-00000001',
        'USR-00000002',
        'PTF-00000002',
        undefined,
        'high',
        'Reason',
        'admin',
      );

      setupSuccessfulMocks({ suggestedPortfolio: null });

      await expect(handler.execute(command)).rejects.toThrow(
        PortfolioNotFoundError,
      );
    });

    it('should throw InvalidRiskProfileError when neither suggestedPortfolioId nor suggestedRiskLevel provided', async () => {
      const command = new CreateAdminPortfolioRequestCommand(
        'USR-00000001',
        'USR-00000002',
        'PTF-00000002',
        undefined, // no suggestedPortfolioId
        undefined, // no suggestedRiskLevel
        'Reason',
        'admin',
      );

      setupSuccessfulMocks();

      await expect(handler.execute(command)).rejects.toThrow(
        InvalidRiskProfileError,
      );
    });

    it('should allow risk level downgrade (medium → low)', async () => {
      const command = new CreateAdminPortfolioRequestCommand(
        'USR-00000001',
        'USR-00000002',
        'PTF-00000002',
        undefined,
        'low', // lower than current (medium)
        'Reason',
        'admin',
      );

      setupSuccessfulMocks({
        suggestedPortfolio: {
          ...mockSuggestedPortfolio,
          id: 'PTF-00000003',
          riskLevel: 'low',
        } as any,
      });

      const result = await handler.execute(command);

      expect(result).toBeDefined();
      expect(result.awaitingUserConfirmation).toBe(true);
    });

    it('should throw DuplicatePendingRequestError when pending request exists', async () => {
      const command = new CreateAdminPortfolioRequestCommand(
        'USR-00000001',
        'USR-00000002',
        'PTF-00000002',
        undefined,
        'high',
        'Reason',
        'admin',
      );

      setupSuccessfulMocks({ hasPending: true });

      await expect(handler.execute(command)).rejects.toThrow(
        DuplicatePendingRequestError,
      );
    });

    it('should create request with PENDING_USER_CONFIRMATION status', async () => {
      const command = new CreateAdminPortfolioRequestCommand(
        'USR-00000001',
        'USR-00000002',
        'PTF-00000002',
        undefined,
        'high',
        'Reason',
        'admin',
      );

      setupSuccessfulMocks();

      await handler.execute(command);

      expect(portfolioRequestRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          status: AccountRequestStatus.PENDING_USER_CONFIRMATION,
          requesterId: 'USR-00000001',
        }),
      );
    });

    it('should build risk profile with isOverridden: true', async () => {
      const command = new CreateAdminPortfolioRequestCommand(
        'USR-00000001',
        'USR-00000002',
        'PTF-00000002',
        undefined,
        'high',
        'Reason',
        'admin',
      );

      setupSuccessfulMocks();

      await handler.execute(command);

      expect(portfolioRequestRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          details: expect.objectContaining({
            riskProfile: expect.objectContaining({
              isOverridden: true,
              type: 'high',
            }),
          }),
        }),
      );
    });

    it('should send notifications after creating request', async () => {
      const command = new CreateAdminPortfolioRequestCommand(
        'USR-00000001',
        'USR-00000002',
        'PTF-00000002',
        undefined,
        'high',
        'Reason',
        'admin',
      );

      setupSuccessfulMocks();

      await handler.execute(command);

      expect(notificationPort.notifyAdminRequestCreated).toHaveBeenCalledWith(
        mockRequest,
      );
      expect(
        notificationPort.notifyPendingUserConfirmation,
      ).toHaveBeenCalledWith(mockRequest);
    });
  });
});
