import { ApprovePortfolioRequestHandler } from '@core/application/portfolio-request/commands/approve-portfolio-request/approve-portfolio-request.handler';
import { ApprovePortfolioRequestCommand } from '@core/application/portfolio-request/commands/approve-portfolio-request/approve-portfolio-request.command';
import { TestBuilder, TEST_IP_LAN } from '../../utils/test-builder';
import { RepositoryMockFactory } from '../../utils/repository-mock-factory';
import { AccountRequestStatus } from '@infrastructure/persistence/entities/enums/account-request.enum';
import {
  PortfolioRequestNotFoundError,
  RequestAlreadyProcessedError,
} from '@core/domain/portfolio-request/errors';

describe('ApprovePortfolioRequestHandler', () => {
  let handler: ApprovePortfolioRequestHandler;
  let portfolioRequestRepository: any;
  let notificationPort: any;

  beforeEach(() => {
    portfolioRequestRepository = {
      ...RepositoryMockFactory.createMockRepository(),
      findById: jest.fn(),
      update: jest.fn(),
    };
    notificationPort = {
      notifyRequestApproved: jest.fn(),
    };
    handler = new ApprovePortfolioRequestHandler(
      portfolioRequestRepository,
      notificationPort,
    );
  });

  describe('execute', () => {
    it('should approve pending request successfully', async () => {
      const pendingRequest = TestBuilder.createPortfolioRequest({
        id: 'req-123',
        status: AccountRequestStatus.PENDING_APPROVAL,
      });
      const approvedRequest = TestBuilder.createPortfolioRequest({
        id: 'req-123',
        status: AccountRequestStatus.APPROVED,
        approverId: 'admin-123',
      });

      portfolioRequestRepository.findById.mockResolvedValue(pendingRequest);
      portfolioRequestRepository.update.mockResolvedValue(approvedRequest);

      const command = new ApprovePortfolioRequestCommand(
        'req-123',
        'admin-123',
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
          status: AccountRequestStatus.APPROVED,
          approverId: 'admin-123',
          updatedBy: 'admin-123',
          updatedIp: TEST_IP_LAN,
        }),
      );
      expect(notificationPort.notifyRequestApproved).toHaveBeenCalled();
      expect(result).toBeDefined();
    });

    it('should throw PortfolioRequestNotFoundError when request does not exist', async () => {
      portfolioRequestRepository.findById.mockResolvedValue(null);

      const command = new ApprovePortfolioRequestCommand(
        'non-existent',
        'admin-123',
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

      const command = new ApprovePortfolioRequestCommand(
        'req-123',
        'admin-123',
        'admin-123',
      );

      await expect(handler.execute(command)).rejects.toThrow(
        RequestAlreadyProcessedError,
      );
    });

    it('should throw RequestAlreadyProcessedError when request is rejected', async () => {
      const rejectedRequest = TestBuilder.createPortfolioRequest({
        id: 'req-123',
        status: AccountRequestStatus.REJECTED,
      });

      portfolioRequestRepository.findById.mockResolvedValue(rejectedRequest);

      const command = new ApprovePortfolioRequestCommand(
        'req-123',
        'admin-123',
        'admin-123',
      );

      await expect(handler.execute(command)).rejects.toThrow(
        RequestAlreadyProcessedError,
      );
    });

    it('should throw RequestAlreadyProcessedError when request is cancelled', async () => {
      const cancelledRequest = TestBuilder.createPortfolioRequest({
        id: 'req-123',
        status: AccountRequestStatus.CANCELLED,
      });

      portfolioRequestRepository.findById.mockResolvedValue(cancelledRequest);

      const command = new ApprovePortfolioRequestCommand(
        'req-123',
        'admin-123',
        'admin-123',
      );

      await expect(handler.execute(command)).rejects.toThrow(
        RequestAlreadyProcessedError,
      );
    });

    it('should set approvedAt timestamp', async () => {
      const pendingRequest = TestBuilder.createPortfolioRequest({
        id: 'req-123',
        status: AccountRequestStatus.PENDING_APPROVAL,
      });
      const approvedRequest = TestBuilder.createPortfolioRequest({
        id: 'req-123',
        status: AccountRequestStatus.APPROVED,
      });

      portfolioRequestRepository.findById.mockResolvedValue(pendingRequest);
      portfolioRequestRepository.update.mockResolvedValue(approvedRequest);

      const command = new ApprovePortfolioRequestCommand(
        'req-123',
        'admin-123',
        'admin-123',
      );

      await handler.execute(command);

      expect(portfolioRequestRepository.update).toHaveBeenCalledWith(
        'req-123',
        expect.objectContaining({
          approvedAt: expect.any(Date),
        }),
      );
    });
  });
});
