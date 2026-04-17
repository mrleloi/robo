import { EmailNotificationAdapter } from '@infrastructure/adapters/withdraw-request/email-notification.adapter';
import {
  AccountRequestStatus,
  AccountRequestType,
} from '@persistence/entities/enums';

describe('WithdrawEmailNotificationAdapter', () => {
  let adapter: EmailNotificationAdapter;
  let logSpy: jest.SpyInstance;

  const mockRequest = {
    id: 'wr-123',
    accountId: 'ACC-00000001',
    requesterId: 'user-123',
    requestType: AccountRequestType.FUND_WITHDRAWAL,
    status: AccountRequestStatus.PENDING_APPROVAL,
    requestDate: new Date(),
    createdAt: new Date(),
  } as any;

  beforeEach(() => {
    adapter = new EmailNotificationAdapter();
    logSpy = jest.spyOn((adapter as any).logger, 'log').mockImplementation();
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('notifyRequestCreated', () => {
    it('should log request creation notification', async () => {
      await adapter.notifyRequestCreated(mockRequest);

      expect(logSpy).toHaveBeenCalledWith(
        expect.stringContaining('Request created'),
      );
      expect(logSpy).toHaveBeenCalledWith(expect.stringContaining('wr-123'));
      expect(logSpy).toHaveBeenCalledWith(
        expect.stringContaining('ACC-00000001'),
      );
    });

    it('should not throw error', async () => {
      await expect(
        adapter.notifyRequestCreated(mockRequest),
      ).resolves.not.toThrow();
    });
  });

  describe('notifyRequestApproved', () => {
    it('should log request approval notification', async () => {
      await adapter.notifyRequestApproved(mockRequest);

      expect(logSpy).toHaveBeenCalledWith(
        expect.stringContaining('Request approved'),
      );
      expect(logSpy).toHaveBeenCalledWith(expect.stringContaining('wr-123'));
    });

    it('should not throw error', async () => {
      await expect(
        adapter.notifyRequestApproved(mockRequest),
      ).resolves.not.toThrow();
    });
  });

  describe('notifyRequestRejected', () => {
    it('should log request rejection notification with reason', async () => {
      await adapter.notifyRequestRejected(mockRequest, 'Insufficient balance');

      expect(logSpy).toHaveBeenCalledWith(
        expect.stringContaining('Request rejected'),
      );
      expect(logSpy).toHaveBeenCalledWith(expect.stringContaining('wr-123'));
      expect(logSpy).toHaveBeenCalledWith(
        expect.stringContaining('Insufficient balance'),
      );
    });

    it('should not throw error', async () => {
      await expect(
        adapter.notifyRequestRejected(mockRequest, 'Invalid request'),
      ).resolves.not.toThrow();
    });
  });

  describe('notifyRequestCompleted', () => {
    it('should log request completion notification', async () => {
      await adapter.notifyRequestCompleted(mockRequest);

      expect(logSpy).toHaveBeenCalledWith(
        expect.stringContaining('Request completed'),
      );
      expect(logSpy).toHaveBeenCalledWith(expect.stringContaining('wr-123'));
    });

    it('should not throw error', async () => {
      await expect(
        adapter.notifyRequestCompleted(mockRequest),
      ).resolves.not.toThrow();
    });
  });

  describe('notifyRequestSubmitted', () => {
    it('should log request submission notification', async () => {
      await adapter.notifyRequestSubmitted(mockRequest);

      expect(logSpy).toHaveBeenCalledWith(
        expect.stringContaining('Request submitted'),
      );
      expect(logSpy).toHaveBeenCalledWith(expect.stringContaining('wr-123'));
    });

    it('should not throw error', async () => {
      await expect(
        adapter.notifyRequestSubmitted(mockRequest),
      ).resolves.not.toThrow();
    });
  });

  describe('notifyRequestCancelled', () => {
    it('should log request cancellation notification', async () => {
      await adapter.notifyRequestCancelled(mockRequest);

      expect(logSpy).toHaveBeenCalledWith(
        expect.stringContaining('Request cancelled'),
      );
      expect(logSpy).toHaveBeenCalledWith(expect.stringContaining('wr-123'));
    });

    it('should not throw error', async () => {
      await expect(
        adapter.notifyRequestCancelled(mockRequest),
      ).resolves.not.toThrow();
    });
  });

  describe('notifyPendingApproval', () => {
    it('should log pending approval notification with approver IDs', async () => {
      await adapter.notifyPendingApproval(mockRequest, [1, 2, 3]);

      expect(logSpy).toHaveBeenCalledWith(
        expect.stringContaining('Pending approval'),
      );
      expect(logSpy).toHaveBeenCalledWith(expect.stringContaining('wr-123'));
      expect(logSpy).toHaveBeenCalledWith(expect.stringContaining('1, 2, 3'));
    });

    it('should not throw error', async () => {
      await expect(
        adapter.notifyPendingApproval(mockRequest, [1]),
      ).resolves.not.toThrow();
    });
  });
});
