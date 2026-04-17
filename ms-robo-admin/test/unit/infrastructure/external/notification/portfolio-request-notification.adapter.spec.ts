import { Logger } from '@nestjs/common';
import { PortfolioRequestNotificationAdapter } from '@infrastructure/external/notification/portfolio-request-notification.adapter';
import { AccountRequestEntity } from '@persistence/entities/account/account-request.entity';
import { AccountRequestType } from '@persistence/entities/enums';

describe('PortfolioRequestNotificationAdapter', () => {
  let adapter: PortfolioRequestNotificationAdapter;
  let logSpy: jest.SpyInstance;

  const mockRequest: Partial<AccountRequestEntity> = {
    id: 'REQ001',
    requestType: AccountRequestType.PORTFOLIO_ASSIGNMENT,
    accountId: 'ACC001',
    requesterId: 'USR001',
    requestDate: new Date('2024-01-01'),
  };

  beforeEach(() => {
    adapter = new PortfolioRequestNotificationAdapter();
    logSpy = jest.spyOn(Logger.prototype, 'log').mockImplementation();
  });

  afterEach(() => {
    logSpy.mockRestore();
  });

  describe('notifyRequestCreated', () => {
    it('should log request created notification', async () => {
      // Act
      await adapter.notifyRequestCreated(mockRequest as AccountRequestEntity);

      // Assert
      expect(logSpy).toHaveBeenCalledWith(
        expect.stringContaining('Portfolio request created: REQ001'),
      );
    });
  });

  describe('notifyRequestSubmitted', () => {
    it('should log request submitted notification', async () => {
      // Act
      await adapter.notifyRequestSubmitted(mockRequest as AccountRequestEntity);

      // Assert
      expect(logSpy).toHaveBeenCalledWith(
        expect.stringContaining('submitted for approval: REQ001'),
      );
    });
  });

  describe('notifyAdminRequestCreated', () => {
    it('should log admin-initiated request created notification', async () => {
      // Act
      await adapter.notifyAdminRequestCreated(
        mockRequest as AccountRequestEntity,
      );

      // Assert
      expect(logSpy).toHaveBeenCalledWith(
        expect.stringContaining(
          'Admin-initiated portfolio request created: REQ001',
        ),
      );
    });
  });

  describe('notifyUserConfirmed', () => {
    it('should log user confirmed notification', async () => {
      // Act
      await adapter.notifyUserConfirmed(mockRequest as AccountRequestEntity);

      // Assert
      expect(logSpy).toHaveBeenCalledWith(
        expect.stringContaining('User confirmed portfolio request: REQ001'),
      );
    });
  });

  describe('notifyRequestApproved', () => {
    it('should log request approved notification', async () => {
      // Act
      await adapter.notifyRequestApproved(mockRequest as AccountRequestEntity);

      // Assert
      expect(logSpy).toHaveBeenCalledWith(
        expect.stringContaining('Portfolio request approved: REQ001'),
      );
    });
  });

  describe('notifyRequestRejected', () => {
    it('should log request rejected notification with reason', async () => {
      // Arrange
      const reason = 'Risk profile mismatch';

      // Act
      await adapter.notifyRequestRejected(
        mockRequest as AccountRequestEntity,
        reason,
      );

      // Assert
      expect(logSpy).toHaveBeenCalledWith(
        expect.stringContaining(
          'Portfolio request rejected: REQ001, reason: Risk profile mismatch',
        ),
      );
    });
  });

  describe('notifyRequestCompleted', () => {
    it('should log request completed notification', async () => {
      // Act
      await adapter.notifyRequestCompleted(mockRequest as AccountRequestEntity);

      // Assert
      expect(logSpy).toHaveBeenCalledWith(
        expect.stringContaining('Portfolio request completed: REQ001'),
      );
    });
  });

  describe('notifyRequestCancelled', () => {
    it('should log request cancelled notification', async () => {
      // Act
      await adapter.notifyRequestCancelled(mockRequest as AccountRequestEntity);

      // Assert
      expect(logSpy).toHaveBeenCalledWith(
        expect.stringContaining('Portfolio request cancelled: REQ001'),
      );
    });
  });

  describe('notifyPendingApproval', () => {
    it('should log pending approval notification with approver IDs', async () => {
      // Arrange
      const approverIds = [1, 2, 3];

      // Act
      await adapter.notifyPendingApproval(
        mockRequest as AccountRequestEntity,
        approverIds,
      );

      // Assert
      expect(logSpy).toHaveBeenCalledWith(
        expect.stringContaining(
          'Pending approval notification for REQ001 to approvers: 1, 2, 3',
        ),
      );
    });
  });

  describe('notifyPendingUserConfirmation', () => {
    it('should log pending user confirmation notification', async () => {
      // Act
      await adapter.notifyPendingUserConfirmation(
        mockRequest as AccountRequestEntity,
      );

      // Assert
      expect(logSpy).toHaveBeenCalledWith(
        expect.stringContaining(
          'Pending user confirmation notification for REQ001',
        ),
      );
    });
  });
});
