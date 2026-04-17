import { FundingEmailNotificationAdapter } from '@infrastructure/adapters/funding-request/email-notification.adapter';
import {
  setupLoggerSpy,
  createMockFundingRequest,
  describeCommonNotificationTests,
  LoggerSpySetup,
} from '../../../../helpers/notification-adapter-test-utils';

describe('FundingEmailNotificationAdapter', () => {
  let adapter: FundingEmailNotificationAdapter;
  let loggerSetup: LoggerSpySetup;

  const mockRequest = createMockFundingRequest();

  beforeEach(() => {
    adapter = new FundingEmailNotificationAdapter();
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
});
