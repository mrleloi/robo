import { CreatePortfolioRequestHandler } from '@core/application/portfolio-request/commands/create-portfolio-request/create-portfolio-request.handler';
import { CreatePortfolioRequestCommand } from '@core/application/portfolio-request/commands/create-portfolio-request/create-portfolio-request.command';
import {
  AccountRequestStatus,
  AccountRequestType,
} from '@persistence/entities/enums';
import {
  PortfolioNotFoundError,
  DuplicatePendingRequestError,
  NoPortfolioChangeRequiredError,
} from '@core/domain/portfolio-request/errors';
import type {
  PortfolioRequestRepositoryPort,
  PortfolioPort,
  PortfolioRequestNotificationPort,
} from '@core/application/portfolio-request/ports';
import {
  createMockPortfolioRequestRepository,
  createMockPortfolioRepository,
  createMockPortfolioRequestNotificationPort,
} from '@test/helpers';
import { TEST_IPS } from '@test/fixtures/test-credentials';

describe('CreatePortfolioRequestHandler', () => {
  let handler: CreatePortfolioRequestHandler;
  let portfolioRequestRepository: jest.Mocked<PortfolioRequestRepositoryPort>;
  let portfolioRepository: jest.Mocked<PortfolioPort>;
  let notificationPort: jest.Mocked<PortfolioRequestNotificationPort>;

  const mockPortfolio = {
    id: 'PTF-00000001',
    name: 'Conservative Portfolio',
    riskLevel: 'CONSERVATIVE',
    templateId: 'TPL-00000001',
    createdAt: new Date(),
  };

  const mockRequest = {
    id: 'REQ-00000001',
    accountId: 'ACC-00000001',
    requesterId: 'USR-00000001',
    requestType: AccountRequestType.PORTFOLIO_ASSIGNMENT,
    status: AccountRequestStatus.PENDING_APPROVAL,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(() => {
    portfolioRequestRepository = createMockPortfolioRequestRepository();
    portfolioRepository = createMockPortfolioRepository();
    notificationPort = createMockPortfolioRequestNotificationPort();

    handler = new CreatePortfolioRequestHandler(
      portfolioRequestRepository,
      portfolioRepository,
      notificationPort,
    );
  });

  describe('execute', () => {
    it('should create portfolio assignment request successfully', async () => {
      // Arrange
      const command = new CreatePortfolioRequestCommand(
        'USR-00000001',
        'ACC-00000001',
        'SUB-00000001',
        { type: 'CONSERVATIVE', score: 20, isOverridden: false },
        null, // No current portfolio - assignment
        'PTF-00000001',
        'user',
        '192.168.1.1',
      );

      portfolioRepository.findById.mockResolvedValue(mockPortfolio as any);
      portfolioRequestRepository.hasPendingRequest.mockResolvedValue(false);
      portfolioRequestRepository.create.mockResolvedValue(mockRequest as any);

      // Act
      const result = await handler.execute(command);

      // Assert
      expect(result).toBeDefined();
      expect(result.requestType).toBe('assignment');
    });

    it('should create portfolio change request successfully', async () => {
      // Arrange
      const currentPortfolio = {
        ...mockPortfolio,
        id: 'PTF-00000002',
        riskLevel: 'BALANCED',
      };

      const command = new CreatePortfolioRequestCommand(
        'USR-00000001',
        'ACC-00000001',
        'SUB-00000001',
        { type: 'CONSERVATIVE', score: 20, isOverridden: false },
        'PTF-00000002', // Has current portfolio - change
        'PTF-00000001',
        'user',
        '192.168.1.1',
      );

      portfolioRepository.findById
        .mockResolvedValueOnce(mockPortfolio as any) // suggested
        .mockResolvedValueOnce(currentPortfolio as any); // current
      portfolioRequestRepository.hasPendingRequest.mockResolvedValue(false);
      portfolioRequestRepository.create.mockResolvedValue({
        ...mockRequest,
        requestType: AccountRequestType.PORTFOLIO_CHANGE,
      } as any);

      // Act
      const result = await handler.execute(command);

      // Assert
      expect(result).toBeDefined();
      expect(result.requestType).toBe('change');
    });

    it('should throw PortfolioNotFoundError when suggested portfolio does not exist', async () => {
      // Arrange
      const command = new CreatePortfolioRequestCommand(
        'USR-00000001',
        'ACC-00000001',
        'SUB-00000001',
        { type: 'CONSERVATIVE', score: 20, isOverridden: false },
        null,
        'PTF-99999999',
        'user',
      );

      portfolioRepository.findById.mockResolvedValue(null);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(
        PortfolioNotFoundError,
      );
    });

    it('should throw NoPortfolioChangeRequiredError when same portfolio is requested', async () => {
      // Arrange
      const command = new CreatePortfolioRequestCommand(
        'USR-00000001',
        'ACC-00000001',
        'SUB-00000001',
        { type: 'CONSERVATIVE', score: 20, isOverridden: false },
        'PTF-00000001', // Same as suggested
        'PTF-00000001',
        'user',
      );

      portfolioRepository.findById.mockResolvedValue(mockPortfolio as any);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(
        NoPortfolioChangeRequiredError,
      );
    });

    it('should throw DuplicatePendingRequestError when pending request exists', async () => {
      // Arrange
      const command = new CreatePortfolioRequestCommand(
        'USR-00000001',
        'ACC-00000001',
        'SUB-00000001',
        { type: 'CONSERVATIVE', score: 20, isOverridden: false },
        null,
        'PTF-00000001',
        'user',
      );

      portfolioRepository.findById.mockResolvedValue(mockPortfolio as any);
      portfolioRequestRepository.hasPendingRequest.mockResolvedValue(true);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(
        DuplicatePendingRequestError,
      );
    });

    it('should create request with correct details for assignment', async () => {
      // Arrange
      const command = new CreatePortfolioRequestCommand(
        'USR-00000001',
        'ACC-00000001',
        'SUB-00000001',
        { type: 'CONSERVATIVE', score: 20, isOverridden: false },
        null,
        'PTF-00000001',
        'user',
        TEST_IPS.DEFAULT,
      );

      portfolioRepository.findById.mockResolvedValue(mockPortfolio as any);
      portfolioRequestRepository.hasPendingRequest.mockResolvedValue(false);
      portfolioRequestRepository.create.mockResolvedValue(mockRequest as any);

      // Act
      await handler.execute(command);

      // Assert
      expect(portfolioRequestRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          accountId: 'ACC-00000001',
          requesterId: 'USR-00000001',
          requestType: AccountRequestType.PORTFOLIO_ASSIGNMENT,
          status: AccountRequestStatus.PENDING_APPROVAL,
          createdBy: 'user',
          createdIp: TEST_IPS.DEFAULT,
        }),
      );
    });

    it('should send notification after creating request', async () => {
      // Arrange
      const command = new CreatePortfolioRequestCommand(
        'USR-00000001',
        'ACC-00000001',
        'SUB-00000001',
        { type: 'CONSERVATIVE', score: 20, isOverridden: false },
        null,
        'PTF-00000001',
        'user',
      );

      portfolioRepository.findById.mockResolvedValue(mockPortfolio as any);
      portfolioRequestRepository.hasPendingRequest.mockResolvedValue(false);
      portfolioRequestRepository.create.mockResolvedValue(mockRequest as any);

      // Act
      await handler.execute(command);

      // Assert
      expect(notificationPort.notifyRequestCreated).toHaveBeenCalledWith(
        mockRequest,
      );
    });

    it('should return suggested portfolio details in result', async () => {
      // Arrange
      const command = new CreatePortfolioRequestCommand(
        'USR-00000001',
        'ACC-00000001',
        'SUB-00000001',
        { type: 'CONSERVATIVE', score: 20, isOverridden: false },
        null,
        'PTF-00000001',
        'user',
      );

      portfolioRepository.findById.mockResolvedValue(mockPortfolio as any);
      portfolioRequestRepository.hasPendingRequest.mockResolvedValue(false);
      portfolioRequestRepository.create.mockResolvedValue(mockRequest as any);

      // Act
      const result = await handler.execute(command);

      // Assert
      expect(result.suggestedPortfolioCode).toBe('PTF-00000001');
      expect(result.suggestedRiskLevel).toBe('CONSERVATIVE');
    });
  });
});
