import { CreatePortfolioRequestHandler } from '@core/application/portfolio-request/commands/create-portfolio-request/create-portfolio-request.handler';
import { CreatePortfolioRequestCommand } from '@core/application/portfolio-request/commands/create-portfolio-request/create-portfolio-request.command';
import { TestBuilder, TEST_IP } from '../../utils/test-builder';
import { RepositoryMockFactory } from '../../utils/repository-mock-factory';
import {
  AccountRequestStatus,
  AccountRequestType,
} from '@infrastructure/persistence/entities/enums/account-request.enum';
import {
  PortfolioNotFoundError,
  DuplicatePendingRequestError,
  NoPortfolioChangeRequiredError,
} from '@core/domain/portfolio-request/errors';

describe('CreatePortfolioRequestHandler', () => {
  let handler: CreatePortfolioRequestHandler;
  let portfolioRequestRepository: any;
  let portfolioRepository: any;
  let notificationPort: any;

  beforeEach(() => {
    portfolioRequestRepository = {
      ...RepositoryMockFactory.createMockRepository(),
      hasPendingRequest: jest.fn(),
      create: jest.fn(),
    };
    portfolioRepository = {
      ...RepositoryMockFactory.createMockRepository(),
      findById: jest.fn(),
    };
    notificationPort = {
      notifyRequestCreated: jest.fn(),
    };
    handler = new CreatePortfolioRequestHandler(
      portfolioRequestRepository,
      portfolioRepository,
      notificationPort,
    );
  });

  describe('execute', () => {
    it('should create portfolio assignment request successfully', async () => {
      const suggestedPortfolio = TestBuilder.createPortfolio({
        id: 'ptf-new',
        riskLevel: 'medium',
      });
      const createdRequest = TestBuilder.createPortfolioRequest({
        id: 'req-123',
        status: AccountRequestStatus.PENDING_APPROVAL,
      });

      portfolioRepository.findById.mockResolvedValue(suggestedPortfolio);
      portfolioRequestRepository.hasPendingRequest.mockResolvedValue(false);
      portfolioRequestRepository.create.mockResolvedValue(createdRequest);

      const command = new CreatePortfolioRequestCommand(
        'user-123',
        'acc-123',
        'sub-123',
        { type: 'BALANCED', score: 35, isOverridden: false },
        null, // no current portfolio = assignment
        'ptf-new',
        'user-123',
        TEST_IP,
      );

      const result = await handler.execute(command);

      expect(portfolioRepository.findById).toHaveBeenCalledWith('ptf-new');
      expect(portfolioRequestRepository.hasPendingRequest).toHaveBeenCalledWith(
        'acc-123',
        AccountRequestType.PORTFOLIO_ASSIGNMENT,
      );
      expect(portfolioRequestRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          accountId: 'acc-123',
          requesterId: 'user-123',
          requestType: AccountRequestType.PORTFOLIO_ASSIGNMENT,
          status: AccountRequestStatus.PENDING_APPROVAL,
        }),
      );
      expect(notificationPort.notifyRequestCreated).toHaveBeenCalled();
      expect(result).toBeDefined();
    });

    it('should create portfolio change request successfully', async () => {
      const currentPortfolio = TestBuilder.createPortfolio({
        id: 'ptf-old',
        riskLevel: 'low',
      });
      const suggestedPortfolio = TestBuilder.createPortfolio({
        id: 'ptf-new',
        riskLevel: 'medium',
      });
      const createdRequest = TestBuilder.createPortfolioRequest({
        id: 'req-456',
        requestType: AccountRequestType.PORTFOLIO_CHANGE,
      });

      portfolioRepository.findById
        .mockResolvedValueOnce(suggestedPortfolio)
        .mockResolvedValueOnce(currentPortfolio);
      portfolioRequestRepository.hasPendingRequest.mockResolvedValue(false);
      portfolioRequestRepository.create.mockResolvedValue(createdRequest);

      const command = new CreatePortfolioRequestCommand(
        'user-123',
        'acc-123',
        'sub-123',
        { type: 'BALANCED', score: 35, isOverridden: false },
        'ptf-old', // has current portfolio = change
        'ptf-new',
        'user-123',
        TEST_IP,
      );

      const result = await handler.execute(command);

      expect(portfolioRequestRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          requestType: AccountRequestType.PORTFOLIO_CHANGE,
        }),
      );
      expect(result).toBeDefined();
    });

    it('should throw PortfolioNotFoundError when suggested portfolio does not exist', async () => {
      portfolioRepository.findById.mockResolvedValue(null);

      const command = new CreatePortfolioRequestCommand(
        'user-123',
        'acc-123',
        'sub-123',
        { type: 'BALANCED', score: 35, isOverridden: false },
        null,
        'non-existent-ptf',
        'user-123',
      );

      await expect(handler.execute(command)).rejects.toThrow(
        PortfolioNotFoundError,
      );
    });

    it('should throw DuplicatePendingRequestError when pending request exists', async () => {
      const suggestedPortfolio = TestBuilder.createPortfolio({ id: 'ptf-new' });

      portfolioRepository.findById.mockResolvedValue(suggestedPortfolio);
      portfolioRequestRepository.hasPendingRequest.mockResolvedValue(true);

      const command = new CreatePortfolioRequestCommand(
        'user-123',
        'acc-123',
        'sub-123',
        { type: 'BALANCED', score: 35, isOverridden: false },
        null,
        'ptf-new',
        'user-123',
      );

      await expect(handler.execute(command)).rejects.toThrow(
        DuplicatePendingRequestError,
      );
    });

    it('should throw NoPortfolioChangeRequiredError when current and suggested are same', async () => {
      const portfolio = TestBuilder.createPortfolio({ id: 'ptf-123' });

      portfolioRepository.findById.mockResolvedValue(portfolio);

      const command = new CreatePortfolioRequestCommand(
        'user-123',
        'acc-123',
        'sub-123',
        { type: 'BALANCED', score: 35, isOverridden: false },
        'ptf-123', // same as suggested
        'ptf-123',
        'user-123',
      );

      await expect(handler.execute(command)).rejects.toThrow(
        NoPortfolioChangeRequiredError,
      );
    });

    it('should include risk profile in request details', async () => {
      const suggestedPortfolio = TestBuilder.createPortfolio({
        id: 'ptf-new',
        riskLevel: 'high',
      });
      const createdRequest = TestBuilder.createPortfolioRequest({
        id: 'req-789',
      });

      portfolioRepository.findById.mockResolvedValue(suggestedPortfolio);
      portfolioRequestRepository.hasPendingRequest.mockResolvedValue(false);
      portfolioRequestRepository.create.mockResolvedValue(createdRequest);

      const riskProfile = {
        type: 'AGGRESSIVE' as const,
        score: 65,
        isOverridden: true,
      };

      const command = new CreatePortfolioRequestCommand(
        'user-123',
        'acc-123',
        'sub-123',
        riskProfile,
        null,
        'ptf-new',
        'user-123',
      );

      await handler.execute(command);

      expect(portfolioRequestRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          details: expect.objectContaining({
            riskProfile,
          }),
        }),
      );
    });
  });
});
