import { RejectPortfolioRequestHandler } from '@core/application/portfolio-request/commands/reject-portfolio-request/reject-portfolio-request.handler';
import { RejectPortfolioRequestCommand } from '@core/application/portfolio-request/commands/reject-portfolio-request/reject-portfolio-request.command';
import { TestBuilder, TEST_IP_LAN } from '../../utils/test-builder';
import { RepositoryMockFactory } from '../../utils/repository-mock-factory';
import { AccountRequestStatus } from '@infrastructure/persistence/entities/enums/account-request.enum';
import {
  PortfolioRequestNotFoundError,
  RequestAlreadyProcessedError,
} from '@core/domain/portfolio-request/errors';

describe('RejectPortfolioRequestHandler', () => {
  let handler: RejectPortfolioRequestHandler;
  let portfolioRequestRepository: any;
  let notificationPort: any;

  beforeEach(() => {
    portfolioRequestRepository = {
      ...RepositoryMockFactory.createMockRepository(),
      findById: jest.fn(),
      update: jest.fn(),
    };
    notificationPort = {
      notifyRequestRejected: jest.fn(),
    };
    handler = new RejectPortfolioRequestHandler(
      portfolioRequestRepository,
      notificationPort,
    );
  });

  describe('execute', () => {
    it('should reject pending request successfully', async () => {
      const pendingRequest = TestBuilder.createPortfolioRequest({
        id: 'req-123',
        status: AccountRequestStatus.PENDING_APPROVAL,
      });
      const rejectedRequest = TestBuilder.createPortfolioRequest({
        id: 'req-123',
        status: AccountRequestStatus.REJECTED,
        rejectionReason: 'Risk profile does not match',
      });

      portfolioRequestRepository.findById.mockResolvedValue(pendingRequest);
      portfolioRequestRepository.update.mockResolvedValue(rejectedRequest);

      const command = new RejectPortfolioRequestCommand(
        'req-123',
        'admin-123',
        'Risk profile does not match',
        'admin-123',
        TEST_IP_LAN,
      );

      const result = await handler.execute(command);

      expect(portfolioRequestRepository.findById).toHaveBeenCalledWith(
        'req-123',
      );
      expect(portfolioRequestRepository.update).toHaveBeenCalledWith(
        'req-123',
        expect.objectContaining({
          status: AccountRequestStatus.REJECTED,
          approverId: 'admin-123',
          rejectionReason: 'Risk profile does not match',
          updatedBy: 'admin-123',
          updatedIp: TEST_IP_LAN,
        }),
      );
      expect(notificationPort.notifyRequestRejected).toHaveBeenCalledWith(
        rejectedRequest,
        'Risk profile does not match',
      );
      expect(result).toBeDefined();
    });

    it('should throw PortfolioRequestNotFoundError when request does not exist', async () => {
      portfolioRequestRepository.findById.mockResolvedValue(null);

      const command = new RejectPortfolioRequestCommand(
        'non-existent',
        'admin-123',
        'Invalid request',
        'admin-123',
      );

      await expect(handler.execute(command)).rejects.toThrow(
        PortfolioRequestNotFoundError,
      );
    });

    it('should throw RequestAlreadyProcessedError when request is completed', async () => {
      const completedRequest = TestBuilder.createPortfolioRequest({
        id: 'req-123',
        status: AccountRequestStatus.COMPLETED,
      });

      portfolioRequestRepository.findById.mockResolvedValue(completedRequest);

      const command = new RejectPortfolioRequestCommand(
        'req-123',
        'admin-123',
        'Too late',
        'admin-123',
      );

      await expect(handler.execute(command)).rejects.toThrow(
        RequestAlreadyProcessedError,
      );
    });

    it('should throw RequestAlreadyProcessedError when already rejected', async () => {
      const rejectedRequest = TestBuilder.createPortfolioRequest({
        id: 'req-123',
        status: AccountRequestStatus.REJECTED,
      });

      portfolioRequestRepository.findById.mockResolvedValue(rejectedRequest);

      const command = new RejectPortfolioRequestCommand(
        'req-123',
        'admin-123',
        'Already rejected',
        'admin-123',
      );

      await expect(handler.execute(command)).rejects.toThrow(
        RequestAlreadyProcessedError,
      );
    });

    it('should throw RequestAlreadyProcessedError when cancelled', async () => {
      const cancelledRequest = TestBuilder.createPortfolioRequest({
        id: 'req-123',
        status: AccountRequestStatus.CANCELLED,
      });

      portfolioRequestRepository.findById.mockResolvedValue(cancelledRequest);

      const command = new RejectPortfolioRequestCommand(
        'req-123',
        'admin-123',
        'Was cancelled',
        'admin-123',
      );

      await expect(handler.execute(command)).rejects.toThrow(
        RequestAlreadyProcessedError,
      );
    });

    it('should include rejection reason in result', async () => {
      const pendingRequest = TestBuilder.createPortfolioRequest({
        id: 'req-123',
        status: AccountRequestStatus.PENDING_APPROVAL,
      });
      const rejectedRequest = TestBuilder.createPortfolioRequest({
        id: 'req-123',
        status: AccountRequestStatus.REJECTED,
        rejectionReason: 'Custom rejection reason',
      });

      portfolioRequestRepository.findById.mockResolvedValue(pendingRequest);
      portfolioRequestRepository.update.mockResolvedValue(rejectedRequest);

      const command = new RejectPortfolioRequestCommand(
        'req-123',
        'admin-123',
        'Custom rejection reason',
        'admin-123',
      );

      const result = await handler.execute(command);

      expect(result.reason).toBe('Custom rejection reason');
    });
  });
});
