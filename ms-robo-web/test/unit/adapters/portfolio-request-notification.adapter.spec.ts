import { PortfolioRequestNotificationAdapter } from '@infrastructure/external/notification/portfolio-request-notification.adapter';
import { AccountRequestEntity } from '@persistence/entities/account/account-request.entity';

describe('PortfolioRequestNotificationAdapter', () => {
  let adapter: PortfolioRequestNotificationAdapter;
  let mockRequest: Partial<AccountRequestEntity>;
  let logSpy: jest.SpyInstance;

  beforeEach(() => {
    adapter = new PortfolioRequestNotificationAdapter();
    mockRequest = {
      id: 'REQ-00000001',
      requestType: 'PORTFOLIO_CREATION',
    };
    // Mock the Logger.log method
    logSpy = jest.spyOn((adapter as any).logger, 'log').mockImplementation();
  });

  afterEach(() => {
    logSpy.mockRestore();
  });

  describe('notifyRequestCreated', () => {
    it('should log request created message', async () => {
      await adapter.notifyRequestCreated(mockRequest as AccountRequestEntity);

      expect(logSpy).toHaveBeenCalledWith(
        `Portfolio request created: ${mockRequest.id} (${mockRequest.requestType})`,
      );
    });
  });

  describe('notifyRequestSubmitted', () => {
    it('should log request submitted message', async () => {
      await adapter.notifyRequestSubmitted(mockRequest as AccountRequestEntity);

      expect(logSpy).toHaveBeenCalledWith(
        `Portfolio request submitted for approval: ${mockRequest.id}`,
      );
    });
  });

  describe('notifyAdminRequestCreated', () => {
    it('should log admin request created message', async () => {
      await adapter.notifyAdminRequestCreated(
        mockRequest as AccountRequestEntity,
      );

      expect(logSpy).toHaveBeenCalledWith(
        `Admin-initiated portfolio request created: ${mockRequest.id}`,
      );
    });
  });

  describe('notifyUserConfirmed', () => {
    it('should log user confirmed message', async () => {
      await adapter.notifyUserConfirmed(mockRequest as AccountRequestEntity);

      expect(logSpy).toHaveBeenCalledWith(
        `User confirmed portfolio request: ${mockRequest.id}`,
      );
    });
  });

  describe('notifyRequestApproved', () => {
    it('should log request approved message', async () => {
      await adapter.notifyRequestApproved(mockRequest as AccountRequestEntity);

      expect(logSpy).toHaveBeenCalledWith(
        `Portfolio request approved: ${mockRequest.id}`,
      );
    });
  });

  describe('notifyRequestRejected', () => {
    it('should log request rejected message with reason', async () => {
      const reason = 'Insufficient documentation';
      await adapter.notifyRequestRejected(
        mockRequest as AccountRequestEntity,
        reason,
      );

      expect(logSpy).toHaveBeenCalledWith(
        `Portfolio request rejected: ${mockRequest.id}, reason: ${reason}`,
      );
    });
  });

  describe('notifyRequestCompleted', () => {
    it('should log request completed message', async () => {
      await adapter.notifyRequestCompleted(mockRequest as AccountRequestEntity);

      expect(logSpy).toHaveBeenCalledWith(
        `Portfolio request completed: ${mockRequest.id}`,
      );
    });
  });

  describe('notifyRequestCancelled', () => {
    it('should log request cancelled message', async () => {
      await adapter.notifyRequestCancelled(mockRequest as AccountRequestEntity);

      expect(logSpy).toHaveBeenCalledWith(
        `Portfolio request cancelled: ${mockRequest.id}`,
      );
    });
  });

  describe('notifyPendingApproval', () => {
    it('should log pending approval message with approver IDs', async () => {
      const approverIds = [1, 2, 3];
      await adapter.notifyPendingApproval(
        mockRequest as AccountRequestEntity,
        approverIds,
      );

      expect(logSpy).toHaveBeenCalledWith(
        `Pending approval notification for ${mockRequest.id} to approvers: ${approverIds.join(', ')}`,
      );
    });

    it('should handle empty approver list', async () => {
      const approverIds: number[] = [];
      await adapter.notifyPendingApproval(
        mockRequest as AccountRequestEntity,
        approverIds,
      );

      expect(logSpy).toHaveBeenCalledWith(
        `Pending approval notification for ${mockRequest.id} to approvers: `,
      );
    });
  });

  describe('notifyPendingUserConfirmation', () => {
    it('should log pending user confirmation message', async () => {
      await adapter.notifyPendingUserConfirmation(
        mockRequest as AccountRequestEntity,
      );

      expect(logSpy).toHaveBeenCalledWith(
        `Pending user confirmation notification for ${mockRequest.id}`,
      );
    });
  });
});
