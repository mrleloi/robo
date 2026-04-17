import { GetWithdrawRequestHandler } from '@core/application/withdraw-request/queries/get-withdraw-request/get-withdraw-request.handler';
import { GetWithdrawRequestQuery } from '@core/application/withdraw-request/queries/get-withdraw-request/get-withdraw-request.query';
import {
  AccountRequestStatus,
  AccountRequestType,
} from '@persistence/entities/enums';
import { WithdrawRequestNotFoundError } from '@core/domain/withdraw-request/errors';

describe('GetWithdrawRequestHandler', () => {
  let handler: GetWithdrawRequestHandler;
  let repository: any;

  const mockRequest = {
    id: 'wr-123',
    accountId: 'ACC-00000001',
    requesterId: '123',
    requester: { firstName: 'John', lastName: 'Doe' },
    requestType: AccountRequestType.FUND_WITHDRAWAL,
    requestDate: new Date('2025-01-15'),
    status: AccountRequestStatus.PENDING_APPROVAL,
    amount: 5000,
    currency: 'SGD',
    details: { withdrawalMethod: 'bank_transfer' },
    approverId: null,
    approver: null,
    approvedAt: null,
    rejectionReason: null,
    processedAt: null,
    expiresAt: new Date('2025-01-22'),
    createdAt: new Date('2025-01-15'),
    updatedAt: new Date('2025-01-15'),
  };

  beforeEach(() => {
    repository = {
      findById: jest.fn(),
    };

    handler = new GetWithdrawRequestHandler(repository);
  });

  describe('execute', () => {
    it('should return withdraw request successfully', async () => {
      const query = new GetWithdrawRequestQuery('wr-123', 123);

      repository.findById.mockResolvedValue(mockRequest);

      const result = await handler.execute(query);

      expect(result.id).toBe('wr-123');
      expect(result.accountId).toBe('ACC-00000001');
      expect(result.requesterId).toBe('123');
      expect(result.requesterName).toBe('John Doe');
      expect(result.requestType).toBe(AccountRequestType.FUND_WITHDRAWAL);
      expect(result.status).toBe(AccountRequestStatus.PENDING_APPROVAL);
      expect(result.amount).toBe('5000');
      expect(result.currency).toBe('SGD');
    });

    it('should throw error when request not found', async () => {
      const query = new GetWithdrawRequestQuery('wr-nonexistent', 123);

      repository.findById.mockResolvedValue(null);

      await expect(handler.execute(query)).rejects.toThrow(
        WithdrawRequestNotFoundError,
      );
    });

    it('should handle approved request with approver info', async () => {
      const query = new GetWithdrawRequestQuery('wr-123', 123);

      const approvedRequest = {
        ...mockRequest,
        status: AccountRequestStatus.APPROVED,
        approverId: 'approver-456',
        approver: { firstName: 'Admin', lastName: 'User' },
        approvedAt: new Date('2025-01-16'),
      };

      repository.findById.mockResolvedValue(approvedRequest);

      const result = await handler.execute(query);

      expect(result.status).toBe(AccountRequestStatus.APPROVED);
      expect(result.approverId).toBe('approver-456');
      expect(result.approverName).toBe('Admin User');
      expect(result.approvedAt).toEqual(new Date('2025-01-16'));
    });

    it('should handle rejected request with reason', async () => {
      const query = new GetWithdrawRequestQuery('wr-123', 123);

      const rejectedRequest = {
        ...mockRequest,
        status: AccountRequestStatus.REJECTED,
        approverId: 'approver-456',
        approver: { firstName: 'Admin', lastName: 'User' },
        approvedAt: new Date('2025-01-16'),
        rejectionReason: 'Insufficient documentation',
      };

      repository.findById.mockResolvedValue(rejectedRequest);

      const result = await handler.execute(query);

      expect(result.status).toBe(AccountRequestStatus.REJECTED);
      expect(result.rejectionReason).toBe('Insufficient documentation');
    });

    it('should handle request without requester info', async () => {
      const query = new GetWithdrawRequestQuery('wr-123');

      const requestWithoutRequester = {
        ...mockRequest,
        requesterId: null,
        requester: null,
      };

      repository.findById.mockResolvedValue(requestWithoutRequester);

      const result = await handler.execute(query);

      expect(result.requesterId).toBe('');
      expect(result.requesterName).toBeUndefined();
    });

    it('should handle request with partial name', async () => {
      const query = new GetWithdrawRequestQuery('wr-123');

      const requestWithPartialName = {
        ...mockRequest,
        requester: { firstName: 'John', lastName: null },
      };

      repository.findById.mockResolvedValue(requestWithPartialName);

      const result = await handler.execute(query);

      expect(result.requesterName).toBe('John');
    });

    it('should handle processed request', async () => {
      const query = new GetWithdrawRequestQuery('wr-123');

      const processedRequest = {
        ...mockRequest,
        status: AccountRequestStatus.COMPLETED,
        processedAt: new Date('2025-01-17'),
      };

      repository.findById.mockResolvedValue(processedRequest);

      const result = await handler.execute(query);

      expect(result.status).toBe(AccountRequestStatus.COMPLETED);
      expect(result.processedAt).toEqual(new Date('2025-01-17'));
    });

    it('should handle request with null amount and currency', async () => {
      const query = new GetWithdrawRequestQuery('wr-123');

      const requestWithNulls = {
        ...mockRequest,
        amount: null,
        currency: null,
        details: null,
        expiresAt: null,
        updatedAt: null,
      };

      repository.findById.mockResolvedValue(requestWithNulls);

      const result = await handler.execute(query);

      expect(result.amount).toBeUndefined();
      expect(result.currency).toBeUndefined();
      expect(result.details).toBeUndefined();
      expect(result.expiresAt).toBeUndefined();
      expect(result.updatedAt).toBeUndefined();
    });
  });
});
