import { CancelPortfolioRequestHandler } from '@core/application/portfolio-request/commands/cancel-portfolio-request/cancel-portfolio-request.handler';
import { CancelPortfolioRequestCommand } from '@core/application/portfolio-request/commands/cancel-portfolio-request/cancel-portfolio-request.command';
import { TestBuilder, TEST_IP_LAN } from '../../utils/test-builder';
import { RepositoryMockFactory } from '../../utils/repository-mock-factory';
import { AccountRequestStatus } from '@infrastructure/persistence/entities/enums/account-request.enum';
import {
  PortfolioRequestNotFoundError,
  RequestNotCancellableError,
} from '@core/domain/portfolio-request/errors';

describe('CancelPortfolioRequestHandler', () => {
  let handler: CancelPortfolioRequestHandler;
  let portfolioRequestRepository: any;
  let notificationPort: any;

  beforeEach(() => {
    portfolioRequestRepository = {
      ...RepositoryMockFactory.createMockRepository(),
      findById: jest.fn(),
      update: jest.fn(),
    };
    notificationPort = {
      notifyRequestCancelled: jest.fn(),
    };
    handler = new CancelPortfolioRequestHandler(
      portfolioRequestRepository,
      notificationPort,
    );
  });

  describe('execute', () => {
    it('should cancel pending approval request successfully', async () => {
      const pendingRequest = TestBuilder.createPortfolioRequest({
        id: 'req-123',
        status: AccountRequestStatus.PENDING_APPROVAL,
      });
      const cancelledRequest = TestBuilder.createPortfolioRequest({
        id: 'req-123',
        status: AccountRequestStatus.CANCELLED,
      });

      portfolioRequestRepository.findById.mockResolvedValue(pendingRequest);
      portfolioRequestRepository.update.mockResolvedValue(cancelledRequest);

      const command = new CancelPortfolioRequestCommand(
        'req-123',
        123,
        'User requested cancellation',
        'user-123',
        TEST_IP_LAN,
      );

      const result = await handler.execute(command);

      expect(portfolioRequestRepository.findById).toHaveBeenCalledWith(
        'req-123',
      );
      expect(portfolioRequestRepository.update).toHaveBeenCalledWith(
        'req-123',
        expect.objectContaining({
          status: AccountRequestStatus.CANCELLED,
          rejectionReason: 'User requested cancellation',
          updatedBy: 'user-123',
          updatedIp: TEST_IP_LAN,
        }),
      );
      expect(notificationPort.notifyRequestCancelled).toHaveBeenCalled();
      expect(result).toBeDefined();
    });

    it('should cancel pending user confirmation request successfully', async () => {
      const pendingRequest = TestBuilder.createPortfolioRequest({
        id: 'req-123',
        status: AccountRequestStatus.PENDING_USER_CONFIRMATION,
      });
      const cancelledRequest = TestBuilder.createPortfolioRequest({
        id: 'req-123',
        status: AccountRequestStatus.CANCELLED,
      });

      portfolioRequestRepository.findById.mockResolvedValue(pendingRequest);
      portfolioRequestRepository.update.mockResolvedValue(cancelledRequest);

      const command = new CancelPortfolioRequestCommand(
        'req-123',
        123,
        'Admin cancelled request',
        'admin-123',
      );

      const result = await handler.execute(command);

      expect(result).toBeDefined();
    });

    it('should cancel draft request successfully', async () => {
      const draftRequest = TestBuilder.createPortfolioRequest({
        id: 'req-123',
        status: AccountRequestStatus.DRAFT,
      });
      const cancelledRequest = TestBuilder.createPortfolioRequest({
        id: 'req-123',
        status: AccountRequestStatus.CANCELLED,
      });

      portfolioRequestRepository.findById.mockResolvedValue(draftRequest);
      portfolioRequestRepository.update.mockResolvedValue(cancelledRequest);

      const command = new CancelPortfolioRequestCommand('req-123', 123);

      const result = await handler.execute(command);

      expect(result).toBeDefined();
    });

    it('should throw PortfolioRequestNotFoundError when request does not exist', async () => {
      portfolioRequestRepository.findById.mockResolvedValue(null);

      const command = new CancelPortfolioRequestCommand('non-existent', 123);

      await expect(handler.execute(command)).rejects.toThrow(
        PortfolioRequestNotFoundError,
      );
    });

    it('should throw RequestNotCancellableError when request is approved', async () => {
      const approvedRequest = TestBuilder.createPortfolioRequest({
        id: 'req-123',
        status: AccountRequestStatus.APPROVED,
      });

      portfolioRequestRepository.findById.mockResolvedValue(approvedRequest);

      const command = new CancelPortfolioRequestCommand('req-123', 123);

      await expect(handler.execute(command)).rejects.toThrow(
        RequestNotCancellableError,
      );
    });

    it('should throw RequestNotCancellableError when request is processing', async () => {
      const processingRequest = TestBuilder.createPortfolioRequest({
        id: 'req-123',
        status: AccountRequestStatus.PROCESSING,
      });

      portfolioRequestRepository.findById.mockResolvedValue(processingRequest);

      const command = new CancelPortfolioRequestCommand('req-123', 123);

      await expect(handler.execute(command)).rejects.toThrow(
        RequestNotCancellableError,
      );
    });

    it('should throw RequestNotCancellableError when request is completed', async () => {
      const completedRequest = TestBuilder.createPortfolioRequest({
        id: 'req-123',
        status: AccountRequestStatus.COMPLETED,
      });

      portfolioRequestRepository.findById.mockResolvedValue(completedRequest);

      const command = new CancelPortfolioRequestCommand('req-123', 123);

      await expect(handler.execute(command)).rejects.toThrow(
        RequestNotCancellableError,
      );
    });

    it('should throw RequestNotCancellableError when request is rejected', async () => {
      const rejectedRequest = TestBuilder.createPortfolioRequest({
        id: 'req-123',
        status: AccountRequestStatus.REJECTED,
      });

      portfolioRequestRepository.findById.mockResolvedValue(rejectedRequest);

      const command = new CancelPortfolioRequestCommand('req-123', 123);

      await expect(handler.execute(command)).rejects.toThrow(
        RequestNotCancellableError,
      );
    });

    it('should use system as updatedBy when cancelledBy is not provided', async () => {
      const pendingRequest = TestBuilder.createPortfolioRequest({
        id: 'req-123',
        status: AccountRequestStatus.PENDING_APPROVAL,
      });
      const cancelledRequest = TestBuilder.createPortfolioRequest({
        id: 'req-123',
        status: AccountRequestStatus.CANCELLED,
      });

      portfolioRequestRepository.findById.mockResolvedValue(pendingRequest);
      portfolioRequestRepository.update.mockResolvedValue(cancelledRequest);

      const command = new CancelPortfolioRequestCommand('req-123', 123);

      await handler.execute(command);

      expect(portfolioRequestRepository.update).toHaveBeenCalledWith(
        'req-123',
        expect.objectContaining({
          updatedBy: 'system',
        }),
      );
    });
  });
});
