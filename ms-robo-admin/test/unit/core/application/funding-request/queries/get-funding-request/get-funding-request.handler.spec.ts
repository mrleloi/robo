import { GetFundingRequestHandler } from '@core/application/funding-request/queries/get-funding-request/get-funding-request.handler';
import { GetFundingRequestQuery } from '@core/application/funding-request/queries/get-funding-request/get-funding-request.query';
import {
  AccountRequestStatus,
  AccountRequestType,
} from '@persistence/entities/enums';
import { FundingRequestNotFoundError } from '@core/domain/funding-request/errors';
import { Decimal } from 'decimal.js';
import { createMockFundingRequestRepository } from '@test/helpers';

describe('GetFundingRequestHandler', () => {
  let handler: GetFundingRequestHandler;
  let repository: ReturnType<typeof createMockFundingRequestRepository>;

  const mockRequestDate = new Date('2024-01-15');
  const mockCreatedAt = new Date('2024-01-15');
  const mockApprovedAt = new Date('2024-01-16');

  const mockFundingRequest = {
    id: 'REQ-00000001',
    accountId: 'ACC-00000001',
    account: {
      id: 'ACC-00000001',
      name: 'Test Account',
    },
    requesterId: 'USR-00000001',
    requester: {
      id: 'USR-00000001',
      firstName: 'John',
      lastName: 'Doe',
    },
    requestDate: mockRequestDate,
    status: AccountRequestStatus.PENDING_APPROVAL,
    requestType: AccountRequestType.FUND_DEPOSIT,
    amount: new Decimal(10000),
    currency: 'SGD',
    details: {
      attachmentKey: 'funding-requests/USR-00000001/proof.pdf',
      attachmentName: 'proof.pdf',
      attachmentType: 'application/pdf',
      attachmentSize: 1024,
    },
    approverId: null,
    approver: null,
    approvedAt: null,
    rejectionReason: null,
    processedAt: null,
    expiresAt: new Date('2024-02-14'),
    createdAt: mockCreatedAt,
    updatedAt: null,
  };

  const mockApprovedRequest = {
    ...mockFundingRequest,
    id: 'REQ-00000002',
    status: AccountRequestStatus.APPROVED,
    approverId: 'USR-00000002',
    approver: {
      id: 'USR-00000002',
      firstName: 'Admin',
      lastName: 'User',
    },
    approvedAt: mockApprovedAt,
    updatedAt: mockApprovedAt,
  };

  beforeEach(() => {
    repository = createMockFundingRequestRepository();

    handler = new GetFundingRequestHandler(repository);
  });

  describe('execute', () => {
    it('should return funding request when found', async () => {
      // Arrange
      const query = new GetFundingRequestQuery('REQ-00000001');
      repository.findById.mockResolvedValue(mockFundingRequest as any);

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result).toBeDefined();
      expect(result.id).toBe('REQ-00000001');
      expect(result.accountId).toBe('ACC-00000001');
      expect(result.status).toBe(AccountRequestStatus.PENDING_APPROVAL);
      expect(result.statusDisplayName).toBe('Pending Approval');
      expect(repository.findById).toHaveBeenCalledWith('REQ-00000001');
    });

    it('should throw FundingRequestNotFoundError when not found', async () => {
      // Arrange
      const query = new GetFundingRequestQuery('REQ-99999999');
      repository.findById.mockResolvedValue(null);

      // Act & Assert
      await expect(handler.execute(query)).rejects.toThrow(
        FundingRequestNotFoundError,
      );
      expect(repository.findById).toHaveBeenCalledWith('REQ-99999999');
    });

    it('should include account name when available', async () => {
      // Arrange
      const query = new GetFundingRequestQuery('REQ-00000001');
      repository.findById.mockResolvedValue(mockFundingRequest as any);

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result.accountName).toBe('Test Account');
    });

    it('should include requester name when available', async () => {
      // Arrange
      const query = new GetFundingRequestQuery('REQ-00000001');
      repository.findById.mockResolvedValue(mockFundingRequest as any);

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result.requesterName).toBe('John Doe');
    });

    it('should include approver name when available', async () => {
      // Arrange
      const query = new GetFundingRequestQuery('REQ-00000002');
      repository.findById.mockResolvedValue(mockApprovedRequest as any);

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result.approverName).toBe('Admin User');
      expect(result.approverId).toBe('USR-00000002');
      expect(result.approvedAt).toEqual(mockApprovedAt);
    });

    it('should handle null optional fields correctly', async () => {
      // Arrange
      const requestWithoutOptionalFields = {
        ...mockFundingRequest,
        account: null,
        requester: null,
        approver: null,
        approverId: null,
        approvedAt: null,
        rejectionReason: null,
        processedAt: null,
        expiresAt: null,
        updatedAt: null,
      };
      const query = new GetFundingRequestQuery('REQ-00000001');
      repository.findById.mockResolvedValue(
        requestWithoutOptionalFields as any,
      );

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result.accountName).toBeUndefined();
      expect(result.requesterName).toBeUndefined();
      expect(result.approverName).toBeUndefined();
      expect(result.approverId).toBeUndefined();
      expect(result.approvedAt).toBeUndefined();
      expect(result.rejectionReason).toBeUndefined();
      expect(result.processedAt).toBeUndefined();
      expect(result.expiresAt).toBeUndefined();
      expect(result.updatedAt).toBeUndefined();
    });

    it('should include attachment details in the result', async () => {
      // Arrange
      const query = new GetFundingRequestQuery('REQ-00000001');
      repository.findById.mockResolvedValue(mockFundingRequest as any);

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result.details).toBeDefined();
      expect(result.details?.attachmentKey).toBe(
        'funding-requests/USR-00000001/proof.pdf',
      );
      expect(result.details?.attachmentName).toBe('proof.pdf');
      expect(result.details?.attachmentType).toBe('application/pdf');
      expect(result.details?.attachmentSize).toBe(1024);
    });

    it('should convert amount to string', async () => {
      // Arrange
      const query = new GetFundingRequestQuery('REQ-00000001');
      repository.findById.mockResolvedValue(mockFundingRequest as any);

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result.amount).toBe('10000');
      expect(result.currency).toBe('SGD');
    });
  });
});
