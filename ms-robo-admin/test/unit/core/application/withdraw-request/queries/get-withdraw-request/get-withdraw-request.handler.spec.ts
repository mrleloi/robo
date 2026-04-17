import { GetWithdrawRequestHandler } from '@core/application/withdraw-request/queries/get-withdraw-request/get-withdraw-request.handler';
import { GetWithdrawRequestQuery } from '@core/application/withdraw-request/queries/get-withdraw-request/get-withdraw-request.query';
import {
  AccountRequestStatus,
  AccountRequestType,
} from '@persistence/entities/enums';
import { WithdrawRequestNotFoundError } from '@core/domain/withdraw-request/errors';
import { Decimal } from 'decimal.js';
import { createMockWithdrawRequestRepository } from '@test/helpers';

describe('GetWithdrawRequestHandler', () => {
  let handler: GetWithdrawRequestHandler;
  let repository: ReturnType<typeof createMockWithdrawRequestRepository>;

  const mockRequest = {
    id: 'REQ-00000001',
    accountId: 'ACC-00000001',
    requesterId: 'USR-00000001',
    requester: {
      firstName: 'John',
      lastName: 'Doe',
    },
    requestType: AccountRequestType.FUND_WITHDRAWAL,
    requestDate: new Date('2024-01-15'),
    status: AccountRequestStatus.PENDING_APPROVAL,
    amount: new Decimal('1000'),
    currency: 'USD',
    details: {
      bankAccountNumber: '1234567890',
      bankName: 'Test Bank',
    },
    approverId: null,
    approver: null,
    approvedAt: null,
    rejectionReason: null,
    processedAt: null,
    expiresAt: new Date('2024-02-15'),
    createdAt: new Date('2024-01-15'),
    updatedAt: new Date('2024-01-15'),
  };

  beforeEach(() => {
    repository = createMockWithdrawRequestRepository();

    handler = new GetWithdrawRequestHandler(repository);
  });

  describe('execute', () => {
    it('should return withdraw request details successfully', async () => {
      // Arrange
      const query = new GetWithdrawRequestQuery('REQ-00000001');

      repository.findById.mockResolvedValue(mockRequest as any);

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result).toBeDefined();
      expect(result.id).toBe('REQ-00000001');
      expect(result.accountId).toBe('ACC-00000001');
      expect(result.requesterId).toBe('USR-00000001');
      expect(result.requesterName).toBe('John Doe');
      expect(result.requestType).toBe(AccountRequestType.FUND_WITHDRAWAL);
      expect(result.status).toBe(AccountRequestStatus.PENDING_APPROVAL);
      expect(result.statusDisplayName).toBe('Pending Approval');
      expect(result.amount).toBe('1000');
      expect(result.currency).toBe('USD');
    });

    it('should throw WithdrawRequestNotFoundError when request does not exist', async () => {
      // Arrange
      const query = new GetWithdrawRequestQuery('REQ-99999999');

      repository.findById.mockResolvedValue(null);

      // Act & Assert
      await expect(handler.execute(query)).rejects.toThrow(
        WithdrawRequestNotFoundError,
      );
    });

    it('should return request with approver details when approved', async () => {
      // Arrange
      const approvedRequest = {
        ...mockRequest,
        status: AccountRequestStatus.APPROVED,
        approverId: 'USR-00000002',
        approver: {
          firstName: 'Jane',
          lastName: 'Admin',
        },
        approvedAt: new Date('2024-01-16'),
      };

      const query = new GetWithdrawRequestQuery('REQ-00000001');

      repository.findById.mockResolvedValue(approvedRequest as any);

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result.approverId).toBe('USR-00000002');
      expect(result.approverName).toBe('Jane Admin');
      expect(result.approvedAt).toEqual(new Date('2024-01-16'));
    });

    it('should return request with rejection reason when rejected', async () => {
      // Arrange
      const rejectedRequest = {
        ...mockRequest,
        status: AccountRequestStatus.REJECTED,
        rejectionReason: 'Insufficient documentation',
      };

      const query = new GetWithdrawRequestQuery('REQ-00000001');

      repository.findById.mockResolvedValue(rejectedRequest as any);

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result.status).toBe(AccountRequestStatus.REJECTED);
      expect(result.statusDisplayName).toBe('Rejected');
      expect(result.rejectionReason).toBe('Insufficient documentation');
    });

    it('should handle request without requester name', async () => {
      // Arrange
      const requestWithoutRequester = {
        ...mockRequest,
        requester: null,
      };

      const query = new GetWithdrawRequestQuery('REQ-00000001');

      repository.findById.mockResolvedValue(requestWithoutRequester as any);

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result.requesterName).toBeUndefined();
    });

    it('should handle request with partial requester name', async () => {
      // Arrange
      const requestWithPartialName = {
        ...mockRequest,
        requester: {
          firstName: 'John',
          lastName: null,
        },
      };

      const query = new GetWithdrawRequestQuery('REQ-00000001');

      repository.findById.mockResolvedValue(requestWithPartialName as any);

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result.requesterName).toBe('John');
    });

    it('should handle request without amount', async () => {
      // Arrange
      const requestWithoutAmount = {
        ...mockRequest,
        amount: null,
        currency: null,
      };

      const query = new GetWithdrawRequestQuery('REQ-00000001');

      repository.findById.mockResolvedValue(requestWithoutAmount as any);

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result.amount).toBeUndefined();
      expect(result.currency).toBeUndefined();
    });

    it('should include details in the result', async () => {
      // Arrange
      const query = new GetWithdrawRequestQuery('REQ-00000001');

      repository.findById.mockResolvedValue(mockRequest as any);

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result.details).toEqual({
        bankAccountNumber: '1234567890',
        bankName: 'Test Bank',
      });
    });

    it('should include expiry date in the result', async () => {
      // Arrange
      const query = new GetWithdrawRequestQuery('REQ-00000001');

      repository.findById.mockResolvedValue(mockRequest as any);

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result.expiresAt).toEqual(new Date('2024-02-15'));
    });
  });
});
