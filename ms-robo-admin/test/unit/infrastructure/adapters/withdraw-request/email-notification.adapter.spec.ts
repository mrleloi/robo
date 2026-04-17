import { EmailNotificationAdapter } from '@infrastructure/adapters/withdraw-request/email-notification.adapter';
import { AccountRequestEntity } from '@persistence/entities/account/account-request.entity';
import {
  setupLoggerSpy,
  createMockWithdrawalRequest,
  describeCommonNotificationTests,
  LoggerSpySetup,
} from '../../../../helpers/notification-adapter-test-utils';

describe('EmailNotificationAdapter (Withdraw)', () => {
  let adapter: EmailNotificationAdapter;
  let loggerSetup: LoggerSpySetup;

  const mockRequest = createMockWithdrawalRequest();

  beforeEach(() => {
    adapter = new EmailNotificationAdapter();
    loggerSetup = setupLoggerSpy();
  });

  afterEach(() => {
    loggerSetup.cleanup();
  });

  describeCommonNotificationTests(
    () => adapter,
    () => mockRequest,
    () => loggerSetup,
  );

  describe('notifyRequestSubmitted', () => {
    it('should log request submitted notification', async () => {
      await adapter.notifyRequestSubmitted(mockRequest as AccountRequestEntity);

      expect(loggerSetup.logSpy).toHaveBeenCalledWith(
        expect.stringContaining('request submitted for approval: REQ001'),
      );
    });
  });

  describe('notifyRequestCancelled', () => {
    it('should log request cancelled notification', async () => {
      await adapter.notifyRequestCancelled(mockRequest as AccountRequestEntity);

      expect(loggerSetup.logSpy).toHaveBeenCalledWith(
        expect.stringContaining('request cancelled: REQ001'),
      );
    });
  });

  describe('notifyPendingApproval', () => {
    it('should log pending approval notification with approver IDs', async () => {
      const approverIds = [1, 2, 3];

      await adapter.notifyPendingApproval(
        mockRequest as AccountRequestEntity,
        approverIds,
      );

      expect(loggerSetup.logSpy).toHaveBeenCalledWith(
        expect.stringContaining('pending approval: REQ001, approvers: 1, 2, 3'),
      );
    });

    it('should handle empty approver list', async () => {
      const approverIds: number[] = [];

      await adapter.notifyPendingApproval(
        mockRequest as AccountRequestEntity,
        approverIds,
      );

      expect(loggerSetup.logSpy).toHaveBeenCalledWith(
        expect.stringContaining('pending approval: REQ001, approvers:'),
      );
    });
  });
});
