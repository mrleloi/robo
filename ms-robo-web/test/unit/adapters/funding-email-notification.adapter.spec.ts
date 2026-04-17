import { FundingEmailNotificationAdapter } from '@infrastructure/adapters/funding-request/email-notification.adapter';
import {
  AccountRequestStatus,
  AccountRequestType,
} from '@persistence/entities/enums';

describe('FundingEmailNotificationAdapter', () => {
  let adapter: FundingEmailNotificationAdapter;
  let logSpy: jest.SpyInstance;

  const mockRequest = {
    id: 'fr-123',
    accountId: 'ACC-00000001',
    requesterId: 'user-123',
    requestType: AccountRequestType.FUND_DEPOSIT,
    status: AccountRequestStatus.PENDING_APPROVAL,
    requestDate: new Date(),
    createdAt: new Date(),
  } as any;

  beforeEach(() => {
    adapter = new FundingEmailNotificationAdapter();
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
      expect(logSpy).toHaveBeenCalledWith(expect.stringContaining('fr-123'));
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
      expect(logSpy).toHaveBeenCalledWith(expect.stringContaining('fr-123'));
    });

    it('should not throw error', async () => {
      await expect(
        adapter.notifyRequestApproved(mockRequest),
      ).resolves.not.toThrow();
    });
  });

  describe('notifyRequestRejected', () => {
    it('should log request rejection notification with reason', async () => {
      await adapter.notifyRequestRejected(
        mockRequest,
        'Invalid proof of deposit',
      );

      expect(logSpy).toHaveBeenCalledWith(
        expect.stringContaining('Request rejected'),
      );
      expect(logSpy).toHaveBeenCalledWith(expect.stringContaining('fr-123'));
      expect(logSpy).toHaveBeenCalledWith(
        expect.stringContaining('Invalid proof of deposit'),
      );
    });

    it('should not throw error', async () => {
      await expect(
        adapter.notifyRequestRejected(mockRequest, 'Invalid document'),
      ).resolves.not.toThrow();
    });
  });

  describe('notifyRequestCompleted', () => {
    it('should log request completion notification', async () => {
      await adapter.notifyRequestCompleted(mockRequest);

      expect(logSpy).toHaveBeenCalledWith(
        expect.stringContaining('Request completed'),
      );
      expect(logSpy).toHaveBeenCalledWith(expect.stringContaining('fr-123'));
    });

    it('should not throw error', async () => {
      await expect(
        adapter.notifyRequestCompleted(mockRequest),
      ).resolves.not.toThrow();
    });
  });
});
