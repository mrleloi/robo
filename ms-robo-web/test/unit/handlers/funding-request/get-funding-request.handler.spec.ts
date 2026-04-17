import { GetFundingRequestHandler } from '@core/application/funding-request/queries/get-funding-request/get-funding-request.handler';
import { GetFundingRequestQuery } from '@core/application/funding-request/queries/get-funding-request/get-funding-request.query';
import { AccountRequestStatus } from '@persistence/entities/enums';
import { FundingRequestNotFoundError } from '@core/domain/funding-request/errors';
import Decimal from 'decimal.js';

describe('GetFundingRequestHandler', () => {
  let handler: GetFundingRequestHandler;
  let repository: any;

  const mockRequest = {
    id: 'fr-123',
    accountId: 'ACC-00000001',
    account: { name: 'John Doe Account' },
    requesterId: 'user-123',
    requester: { firstName: 'John', lastName: 'Doe' },
    requestDate: new Date('2025-01-10'),
    status: AccountRequestStatus.PENDING_APPROVAL,
    amount: new Decimal(5000),
    currency: 'SGD',
    details: {
      attachmentKey: 'uploads/proof.pdf',
      attachmentName: 'proof.pdf',
    },
    approverId: null,
    approver: null,
    approvedAt: null,
    rejectionReason: null,
    processedAt: null,
    expiresAt: new Date('2025-02-09'),
    createdAt: new Date('2025-01-10'),
    updatedAt: null,
  };

  beforeEach(() => {
    repository = {
      findById: jest.fn(),
    };

    handler = new GetFundingRequestHandler(repository);
  });

  describe('execute', () => {
    it('should return funding request when found', async () => {
      const query = new GetFundingRequestQuery('fr-123');

      repository.findById.mockResolvedValue(mockRequest);

      const result = await handler.execute(query);

      expect(result.id).toBe('fr-123');
      expect(result.accountId).toBe('ACC-00000001');
      expect(result.accountName).toBe('John Doe Account');
      expect(result.requesterName).toBe('John Doe');
      expect(result.status).toBe(AccountRequestStatus.PENDING_APPROVAL);
      expect(result.statusDisplayName).toBe('Pending Approval');
    });

    it('should throw error when request not found', async () => {
      const query = new GetFundingRequestQuery('fr-nonexistent');

      repository.findById.mockResolvedValue(null);

      await expect(handler.execute(query)).rejects.toThrow(
        FundingRequestNotFoundError,
      );
    });

    it('should handle request without account name', async () => {
      const query = new GetFundingRequestQuery('fr-123');

      repository.findById.mockResolvedValue({
        ...mockRequest,
        account: null,
      });

      const result = await handler.execute(query);

      expect(result.accountName).toBeUndefined();
    });

    it('should handle request without requester details', async () => {
      const query = new GetFundingRequestQuery('fr-123');

      repository.findById.mockResolvedValue({
        ...mockRequest,
        requester: null,
      });

      const result = await handler.execute(query);

      expect(result.requesterName).toBeUndefined();
    });

    it('should return approved request with approver details', async () => {
      const query = new GetFundingRequestQuery('fr-123');

      repository.findById.mockResolvedValue({
        ...mockRequest,
        status: AccountRequestStatus.APPROVED,
        approverId: 'admin-1',
        approver: { firstName: 'Admin', lastName: 'User' },
        approvedAt: new Date('2025-01-11'),
      });

      const result = await handler.execute(query);

      expect(result.status).toBe(AccountRequestStatus.APPROVED);
      expect(result.approverId).toBe('admin-1');
      expect(result.approverName).toBe('Admin User');
      expect(result.approvedAt).toBeDefined();
    });

    it('should return rejected request with rejection reason', async () => {
      const query = new GetFundingRequestQuery('fr-123');

      repository.findById.mockResolvedValue({
        ...mockRequest,
        status: AccountRequestStatus.REJECTED,
        rejectionReason: 'Invalid proof of deposit',
      });

      const result = await handler.execute(query);

      expect(result.status).toBe(AccountRequestStatus.REJECTED);
      expect(result.rejectionReason).toBe('Invalid proof of deposit');
    });
  });
});
