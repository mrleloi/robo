import { ConfirmPortfolioRequestHandler } from '@core/application/portfolio-request/commands/confirm-portfolio-request/confirm-portfolio-request.handler';
import { ConfirmPortfolioRequestCommand } from '@core/application/portfolio-request/commands/confirm-portfolio-request/confirm-portfolio-request.command';
import { TestBuilder, TEST_IP_LAN } from '../../utils/test-builder';
import { RepositoryMockFactory } from '../../utils/repository-mock-factory';
import { AccountRequestStatus } from '@infrastructure/persistence/entities/enums/account-request.enum';
import { PortfolioStatus } from '@infrastructure/persistence/entities/enums/portfolio.enum';
import { RiskLevel } from '@infrastructure/persistence/entities/enums/holdings.enum';
import {
  PortfolioRequestNotFoundError,
  UnauthorizedConfirmationError,
  RequestAlreadyConfirmedError,
  PortfolioRequestInvalidStatusTransitionError,
} from '@core/domain/portfolio-request/errors';

describe('ConfirmPortfolioRequestHandler', () => {
  let handler: ConfirmPortfolioRequestHandler;
  let portfolioRequestRepository: any;
  let notificationPort: any;
  let portfolioRepository: any;
  let submissionRepository: any;
  let portfolioAccountService: any;
  let portfolioDetailRepository: any;

  const modelPortfolio = {
    id: 'model-portfolio-id',
    companyId: 'company-1',
    riskLevel: RiskLevel.MEDIUM,
    name: 'Balanced Portfolio',
    status: PortfolioStatus.ACTIVE,
    isPrimary: false,
    userId: null,
  };

  beforeEach(() => {
    portfolioRequestRepository = {
      ...RepositoryMockFactory.createMockRepository(),
      findById: jest.fn(),
      update: jest.fn(),
    };
    notificationPort = {
      notifyUserConfirmed: jest.fn(),
      notifyRequestApproved: jest.fn(),
      notifyRequestCompleted: jest.fn(),
    };
    portfolioRepository = {
      findById: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    };
    submissionRepository = {
      findById: jest.fn(),
      update: jest.fn(),
    };
    portfolioAccountService = {
      createAccountForPortfolio: jest.fn(),
      copyPortfolioDetailsFromModel: jest.fn(),
    };
    portfolioDetailRepository = {
      deleteByPortfolioId: jest.fn(),
    };
    handler = new ConfirmPortfolioRequestHandler(
      portfolioRequestRepository,
      notificationPort,
      portfolioRepository,
      submissionRepository,
      portfolioAccountService,
      portfolioDetailRepository,
    );
  });

  const createPendingRequest = (overrides?: Partial<any>) =>
    TestBuilder.createPortfolioRequest({
      id: 'req-123',
      status: AccountRequestStatus.PENDING_USER_CONFIRMATION,
      details: {
        targetUserId: 'user-123',
        initiatedBy: 'admin',
        suggestedPortfolioId: 'model-portfolio-id',
        currentPortfolioId: 'old-portfolio-id',
        submissionId: 'sub-1',
        suggestedRiskLevel: 'medium',
        currentRiskLevel: 'low',
        riskProfile: { type: 'BALANCED', score: 35, isOverridden: false },
      },
      ...overrides,
    });

  const setupAutoProcessMocks = () => {
    const pendingRequest = createPendingRequest();
    const completedRequest = TestBuilder.createPortfolioRequest({
      id: 'req-123',
      status: AccountRequestStatus.COMPLETED,
    });

    const currentPortfolio = {
      id: 'old-portfolio-id',
      companyId: 'company-1',
      riskLevel: RiskLevel.LOW,
      name: 'Current Portfolio',
      status: PortfolioStatus.ACTIVE,
      isPrimary: true,
      userId: 'user-123',
    };

    portfolioRequestRepository.findById
      .mockResolvedValueOnce(pendingRequest)
      .mockResolvedValueOnce({
        ...pendingRequest,
        status: AccountRequestStatus.APPROVED,
      });
    portfolioRequestRepository.update.mockResolvedValue(completedRequest);
    portfolioRepository.findById
      .mockResolvedValueOnce(modelPortfolio) // model portfolio lookup
      .mockResolvedValueOnce(currentPortfolio); // current portfolio lookup
    portfolioRepository.update.mockResolvedValue({
      ...currentPortfolio,
      riskLevel: RiskLevel.MEDIUM,
    });
    portfolioDetailRepository.deleteByPortfolioId.mockResolvedValue(undefined);
    portfolioAccountService.copyPortfolioDetailsFromModel.mockResolvedValue(
      undefined,
    );

    return { pendingRequest, completedRequest, currentPortfolio };
  };

  describe('execute', () => {
    it('should confirm and auto-process request successfully', async () => {
      setupAutoProcessMocks();

      const command = new ConfirmPortfolioRequestCommand(
        'req-123',
        'user-123',
        'user-123',
        TEST_IP_LAN,
      );

      const result = await handler.execute(command);

      expect(result).toBeDefined();
      expect(result.newStatus).toBe(AccountRequestStatus.COMPLETED);
      expect(result.assignedPortfolioId).toBe('old-portfolio-id');
    });

    it('should update existing portfolio riskLevel in-place', async () => {
      setupAutoProcessMocks();

      const command = new ConfirmPortfolioRequestCommand(
        'req-123',
        'user-123',
        'user-123',
        TEST_IP_LAN,
      );
      await handler.execute(command);

      expect(portfolioRepository.update).toHaveBeenCalledWith(
        'old-portfolio-id',
        expect.objectContaining({
          riskLevel: RiskLevel.MEDIUM,
          updatedBy: 'user-123',
        }),
      );
    });

    it('should delete old details and copy new details from model', async () => {
      setupAutoProcessMocks();

      const command = new ConfirmPortfolioRequestCommand(
        'req-123',
        'user-123',
        'user-123',
        TEST_IP_LAN,
      );
      await handler.execute(command);

      expect(
        portfolioDetailRepository.deleteByPortfolioId,
      ).toHaveBeenCalledWith('old-portfolio-id');
      expect(
        portfolioAccountService.copyPortfolioDetailsFromModel,
      ).toHaveBeenCalledWith(
        'old-portfolio-id',
        'company-1',
        RiskLevel.MEDIUM,
        'user-123',
      );
    });

    it('should not create new account or portfolio', async () => {
      setupAutoProcessMocks();

      const command = new ConfirmPortfolioRequestCommand(
        'req-123',
        'user-123',
        'user-123',
        TEST_IP_LAN,
      );
      await handler.execute(command);

      expect(
        portfolioAccountService.createAccountForPortfolio,
      ).not.toHaveBeenCalled();
      expect(portfolioRepository.create).not.toHaveBeenCalled();
    });

    it('should create new portfolio when currentPortfolioId is null (first-time assignment)', async () => {
      const pendingRequest = createPendingRequest({
        details: {
          targetUserId: 'user-123',
          initiatedBy: 'tr',
          suggestedPortfolioId: 'model-portfolio-id',
          currentPortfolioId: null,
          submissionId: 'sub-1',
          suggestedRiskLevel: 'medium',
          currentRiskLevel: null,
          riskProfile: { type: 'BALANCED', score: 35, isOverridden: false },
        },
      });
      const completedRequest = TestBuilder.createPortfolioRequest({
        id: 'req-123',
        status: AccountRequestStatus.COMPLETED,
      });
      const newPortfolio = {
        id: 'new-portfolio-id',
        companyId: 'company-1',
        riskLevel: RiskLevel.MEDIUM,
        name: 'Portfolio - sub-1',
        status: PortfolioStatus.DRAFT,
        isPrimary: true,
        userId: 'user-123',
      };

      portfolioRequestRepository.findById
        .mockResolvedValueOnce(pendingRequest)
        .mockResolvedValueOnce({
          ...pendingRequest,
          status: AccountRequestStatus.APPROVED,
        });
      portfolioRequestRepository.update.mockResolvedValue(completedRequest);
      portfolioRepository.findById.mockResolvedValue(modelPortfolio);
      portfolioRepository.create.mockResolvedValue(newPortfolio);

      const command = new ConfirmPortfolioRequestCommand(
        'req-123',
        'user-123',
        'user-123',
        TEST_IP_LAN,
      );

      const result = await handler.execute(command);

      // Should create new portfolio from model
      expect(portfolioRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          companyId: 'company-1',
          riskLevel: RiskLevel.MEDIUM,
          userId: 'user-123',
          status: PortfolioStatus.DRAFT,
          isPrimary: true,
        }),
      );

      // Should copy details from model
      expect(
        portfolioAccountService.copyPortfolioDetailsFromModel,
      ).toHaveBeenCalledWith(
        'new-portfolio-id',
        'company-1',
        RiskLevel.MEDIUM,
        'user-123',
      );

      // Should link submission to new portfolio
      expect(submissionRepository.update).toHaveBeenCalledWith('sub-1', {
        portfolioId: 'new-portfolio-id',
      });

      // Should NOT update existing portfolio
      expect(portfolioRepository.update).not.toHaveBeenCalled();
      expect(
        portfolioDetailRepository.deleteByPortfolioId,
      ).not.toHaveBeenCalled();

      // Result should reference the new portfolio
      expect(result.assignedPortfolioId).toBe('new-portfolio-id');
    });

    it('should transition request through APPROVED → PROCESSING → COMPLETED', async () => {
      setupAutoProcessMocks();

      const command = new ConfirmPortfolioRequestCommand(
        'req-123',
        'user-123',
        'user-123',
        TEST_IP_LAN,
      );

      await handler.execute(command);

      const updateCalls = portfolioRequestRepository.update.mock.calls;

      // First call: APPROVED
      expect(updateCalls[0][1]).toMatchObject({
        status: AccountRequestStatus.APPROVED,
      });

      // Second call: PROCESSING
      expect(updateCalls[1][1]).toMatchObject({
        status: AccountRequestStatus.PROCESSING,
      });

      // Third call: COMPLETED
      expect(updateCalls[2][1]).toMatchObject({
        status: AccountRequestStatus.COMPLETED,
      });
    });

    it('should call notifyUserConfirmed and notifyRequestCompleted', async () => {
      setupAutoProcessMocks();

      const command = new ConfirmPortfolioRequestCommand(
        'req-123',
        'user-123',
        'user-123',
        TEST_IP_LAN,
      );

      await handler.execute(command);

      expect(notificationPort.notifyUserConfirmed).toHaveBeenCalled();
      expect(notificationPort.notifyRequestCompleted).toHaveBeenCalled();
    });

    it('should mark request FAILED on processing error', async () => {
      const pendingRequest = createPendingRequest();
      portfolioRequestRepository.findById
        .mockResolvedValueOnce(pendingRequest)
        .mockResolvedValueOnce({
          ...pendingRequest,
          status: AccountRequestStatus.APPROVED,
        });
      portfolioRequestRepository.update.mockResolvedValue(pendingRequest);
      portfolioRepository.findById
        .mockResolvedValueOnce(modelPortfolio)
        .mockRejectedValueOnce(new Error('Portfolio lookup failed'));

      const command = new ConfirmPortfolioRequestCommand(
        'req-123',
        'user-123',
        'user-123',
        TEST_IP_LAN,
      );

      await expect(handler.execute(command)).rejects.toThrow(
        'Portfolio lookup failed',
      );

      // Last update call should be FAILED
      const lastCall =
        portfolioRequestRepository.update.mock.calls[
          portfolioRequestRepository.update.mock.calls.length - 1
        ];
      expect(lastCall[1]).toMatchObject({
        status: AccountRequestStatus.FAILED,
        rejectionReason: 'Portfolio lookup failed',
      });
    });

    it('should throw PortfolioRequestNotFoundError when request does not exist', async () => {
      portfolioRequestRepository.findById.mockResolvedValue(null);

      const command = new ConfirmPortfolioRequestCommand(
        'non-existent',
        'user-123',
        'user-123',
      );

      await expect(handler.execute(command)).rejects.toThrow(
        PortfolioRequestNotFoundError,
      );
    });

    it('should throw UnauthorizedConfirmationError when user is not the target', async () => {
      const pendingRequest = TestBuilder.createPortfolioRequest({
        id: 'req-123',
        status: AccountRequestStatus.PENDING_USER_CONFIRMATION,
        details: {
          targetUserId: 'user-456', // different user
          initiatedBy: 'admin',
        },
      });

      portfolioRequestRepository.findById.mockResolvedValue(pendingRequest);

      const command = new ConfirmPortfolioRequestCommand(
        'req-123',
        'user-123', // trying to confirm as different user
        'user-123',
      );

      await expect(handler.execute(command)).rejects.toThrow(
        UnauthorizedConfirmationError,
      );
    });

    it('should throw RequestAlreadyConfirmedError when request is already approved', async () => {
      const approvedRequest = TestBuilder.createPortfolioRequest({
        id: 'req-123',
        status: AccountRequestStatus.APPROVED,
        details: {
          targetUserId: 'user-123',
          initiatedBy: 'admin',
        },
      });

      portfolioRequestRepository.findById.mockResolvedValue(approvedRequest);

      const command = new ConfirmPortfolioRequestCommand(
        'req-123',
        'user-123',
        'user-123',
      );

      await expect(handler.execute(command)).rejects.toThrow(
        RequestAlreadyConfirmedError,
      );
    });

    it('should throw RequestAlreadyConfirmedError when request is processing', async () => {
      const processingRequest = TestBuilder.createPortfolioRequest({
        id: 'req-123',
        status: AccountRequestStatus.PROCESSING,
        details: {
          targetUserId: 'user-123',
          initiatedBy: 'admin',
        },
      });

      portfolioRequestRepository.findById.mockResolvedValue(processingRequest);

      const command = new ConfirmPortfolioRequestCommand(
        'req-123',
        'user-123',
        'user-123',
      );

      await expect(handler.execute(command)).rejects.toThrow(
        RequestAlreadyConfirmedError,
      );
    });

    it('should throw RequestAlreadyConfirmedError when request is completed', async () => {
      const completedRequest = TestBuilder.createPortfolioRequest({
        id: 'req-123',
        status: AccountRequestStatus.COMPLETED,
        details: {
          targetUserId: 'user-123',
          initiatedBy: 'admin',
        },
      });

      portfolioRequestRepository.findById.mockResolvedValue(completedRequest);

      const command = new ConfirmPortfolioRequestCommand(
        'req-123',
        'user-123',
        'user-123',
      );

      await expect(handler.execute(command)).rejects.toThrow(
        RequestAlreadyConfirmedError,
      );
    });

    it('should throw PortfolioRequestInvalidStatusTransitionError for invalid status', async () => {
      const rejectedRequest = TestBuilder.createPortfolioRequest({
        id: 'req-123',
        status: AccountRequestStatus.REJECTED,
        details: {
          targetUserId: 'user-123',
          initiatedBy: 'admin',
        },
      });

      portfolioRequestRepository.findById.mockResolvedValue(rejectedRequest);

      const command = new ConfirmPortfolioRequestCommand(
        'req-123',
        'user-123',
        'user-123',
      );

      await expect(handler.execute(command)).rejects.toThrow(
        PortfolioRequestInvalidStatusTransitionError,
      );
    });
  });
});
