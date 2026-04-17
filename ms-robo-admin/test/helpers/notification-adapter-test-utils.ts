import { Logger } from '@nestjs/common';
import { AccountRequestEntity } from '@persistence/entities/account/account-request.entity';
import {
  AccountRequestStatus,
  AccountRequestType,
} from '@persistence/entities/enums';
import { Decimal } from 'decimal.js';

/**
 * Setup and teardown utilities for notification adapter tests.
 */
export interface LoggerSpySetup {
  /** The jest spy on Logger.prototype.warn */
  logSpy: jest.SpyInstance;
  /** Cleanup function to restore the spy */
  cleanup: () => void;
}

/**
 * Sets up a Logger spy for testing notification adapters.
 * Call cleanup() in afterEach to restore the spy.
 *
 * @returns Setup object containing the spy and cleanup function
 */
export function setupLoggerSpy(): LoggerSpySetup {
  const logSpy = jest.spyOn(Logger.prototype, 'warn').mockImplementation();

  return {
    logSpy,
    cleanup: () => logSpy.mockRestore(),
  };
}

/**
 * Options for creating a mock account request.
 */
export interface MockAccountRequestOptions {
  /** Request ID (default: 'REQ001') */
  id?: string;
  /** Account ID (default: 'ACC001') */
  accountId?: string;
  /** Requester ID (default: 'USR001') */
  requesterId?: string;
  /** Request type */
  requestType: AccountRequestType;
  /** Request date (default: new Date('2024-01-01')) */
  requestDate?: Date;
  /** Request status (default: PENDING_APPROVAL) */
  status?: AccountRequestStatus;
  /** Request amount (default: '1000.00') */
  amount?: string;
  /** Currency (default: 'SGD') */
  currency?: string;
}

/**
 * Creates a mock AccountRequestEntity for testing notification adapters.
 *
 * @param options - Configuration options for the mock request
 * @returns A partial AccountRequestEntity suitable for testing
 */
export function createMockAccountRequest(
  options: MockAccountRequestOptions,
): Partial<AccountRequestEntity> {
  return {
    id: options.id ?? 'REQ001',
    accountId: options.accountId ?? 'ACC001',
    requesterId: options.requesterId ?? 'USR001',
    requestType: options.requestType,
    requestDate: options.requestDate ?? new Date('2024-01-01'),
    status: options.status ?? AccountRequestStatus.PENDING_APPROVAL,
    amount: new Decimal(options.amount ?? '1000.00'),
    currency: options.currency ?? 'SGD',
  };
}

/**
 * Creates a mock funding request (FUND_DEPOSIT type) for testing.
 *
 * @param overrides - Optional overrides for default values
 * @returns A partial AccountRequestEntity for funding requests
 */
export function createMockFundingRequest(
  overrides?: Partial<Omit<MockAccountRequestOptions, 'requestType'>>,
): Partial<AccountRequestEntity> {
  return createMockAccountRequest({
    ...overrides,
    requestType: AccountRequestType.FUND_DEPOSIT,
  });
}

/**
 * Creates a mock withdrawal request (FUND_WITHDRAWAL type) for testing.
 *
 * @param overrides - Optional overrides for default values
 * @returns A partial AccountRequestEntity for withdrawal requests
 */
export function createMockWithdrawalRequest(
  overrides?: Partial<Omit<MockAccountRequestOptions, 'requestType'>>,
): Partial<AccountRequestEntity> {
  return createMockAccountRequest({
    ...overrides,
    amount: overrides?.amount ?? '5000.00',
    requestType: AccountRequestType.FUND_WITHDRAWAL,
  });
}

/**
 * Adapter interface with the common notification methods shared
 * by both funding and withdraw notification adapters.
 */
interface CommonNotificationAdapter {
  notifyRequestCreated(request: AccountRequestEntity): Promise<void>;
  notifyRequestApproved(request: AccountRequestEntity): Promise<void>;
  notifyRequestRejected(
    request: AccountRequestEntity,
    reason: string,
  ): Promise<void>;
  notifyRequestCompleted(request: AccountRequestEntity): Promise<void>;
}

/**
 * Generates shared test cases for notification methods common to both
 * funding and withdraw adapters (created, approved, rejected, completed).
 *
 * @param getAdapter - Returns the adapter under test
 * @param getMockRequest - Returns the mock request
 * @param getLoggerSetup - Returns the logger spy setup
 */
export function describeCommonNotificationTests(
  getAdapter: () => CommonNotificationAdapter,
  getMockRequest: () => Partial<AccountRequestEntity>,
  getLoggerSetup: () => LoggerSpySetup,
): void {
  describe('notifyRequestCreated', () => {
    it('should log request created notification', async () => {
      await getAdapter().notifyRequestCreated(
        getMockRequest() as AccountRequestEntity,
      );
      expect(getLoggerSetup().logSpy).toHaveBeenCalledWith(
        expect.stringContaining('request created: REQ001 for account ACC001'),
      );
    });
  });

  describe('notifyRequestApproved', () => {
    it('should log request approved notification', async () => {
      await getAdapter().notifyRequestApproved(
        getMockRequest() as AccountRequestEntity,
      );
      expect(getLoggerSetup().logSpy).toHaveBeenCalledWith(
        expect.stringContaining('request approved: REQ001'),
      );
    });
  });

  describe('notifyRequestRejected', () => {
    it('should log request rejected notification with reason', async () => {
      const reason = 'Test rejection reason';
      await getAdapter().notifyRequestRejected(
        getMockRequest() as AccountRequestEntity,
        reason,
      );
      expect(getLoggerSetup().logSpy).toHaveBeenCalledWith(
        expect.stringContaining(`request rejected: REQ001, reason: ${reason}`),
      );
    });
  });

  describe('notifyRequestCompleted', () => {
    it('should log request completed notification', async () => {
      await getAdapter().notifyRequestCompleted(
        getMockRequest() as AccountRequestEntity,
      );
      expect(getLoggerSetup().logSpy).toHaveBeenCalledWith(
        expect.stringContaining('request completed: REQ001'),
      );
    });
  });
}
