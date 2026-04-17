import { GetPendingFundingApprovalsHandler } from '@core/application/funding-request/queries/get-pending-funding-approvals/get-pending-funding-approvals.handler';
import { GetPendingFundingApprovalsQuery } from '@core/application/funding-request/queries/get-pending-funding-approvals/get-pending-funding-approvals.query';
import {
  AccountRequestStatus,
  AccountRequestType,
} from '@persistence/entities/enums';
import { Decimal } from 'decimal.js';
import { createMockFundingRequestRepository } from '@test/helpers';

describe('GetPendingFundingApprovalsHandler', () => {
  let handler: GetPendingFundingApprovalsHandler;
  let repository: ReturnType<typeof createMockFundingRequestRepository>;

  const mockRequestDate = new Date('2024-01-15');
  const mockCreatedAt = new Date('2024-01-15');

  const createMockPendingRequest = (id: string, amount: number) => ({
    id,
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
    amount: new Decimal(amount),
    currency: 'SGD',
    details: {
      attachmentKey: `funding-requests/USR-00000001/${id}.pdf`,
      attachmentName: `${id}.pdf`,
      attachmentType: 'application/pdf',
      attachmentSize: 1024,
    },
    createdAt: mockCreatedAt,
    updatedAt: null,
  });

  const mockPendingResults = {
    data: [
      createMockPendingRequest('REQ-00000001', 10000),
      createMockPendingRequest('REQ-00000002', 5000),
      createMockPendingRequest('REQ-00000003', 25000),
    ],
    total: 3,
    page: 1,
    limit: 10,
    totalPages: 1,
  };

  beforeEach(() => {
    repository = createMockFundingRequestRepository();

    handler = new GetPendingFundingApprovalsHandler(repository);
  });

  describe('execute', () => {
    it('should return only PENDING_APPROVAL requests', async () => {
      // Arrange
      const query = new GetPendingFundingApprovalsQuery();
      repository.findPendingApprovals.mockResolvedValue(
        mockPendingResults as any,
      );

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result).toBeDefined();
      expect(result.items).toHaveLength(3);
      result.items.forEach((item) => {
        expect(item.status).toBe(AccountRequestStatus.PENDING_APPROVAL);
        expect(item.statusDisplayName).toBe('Pending Approval');
      });
    });

    it('should return paginated results', async () => {
      // Arrange
      const query = new GetPendingFundingApprovalsQuery(1, 10);
      repository.findPendingApprovals.mockResolvedValue(
        mockPendingResults as any,
      );

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result.total).toBe(3);
      expect(result.page).toBe(1);
      expect(result.limit).toBe(10);
      expect(result.totalPages).toBe(1);
    });

    it('should pass pagination options to repository', async () => {
      // Arrange
      const query = new GetPendingFundingApprovalsQuery(
        2,
        5,
        'requestDate',
        'DESC',
      );

      repository.findPendingApprovals.mockResolvedValue({
        data: [createMockPendingRequest('REQ-00000004', 15000)],
        total: 6,
        page: 2,
        limit: 5,
        totalPages: 2,
      } as any);

      // Act
      await handler.execute(query);

      // Assert
      expect(repository.findPendingApprovals).toHaveBeenCalledWith({
        page: 2,
        limit: 5,
        sortBy: 'requestDate',
        sortOrder: 'DESC',
      });
    });

    it('should use default sort order ASC', async () => {
      // Arrange
      const query = new GetPendingFundingApprovalsQuery();
      repository.findPendingApprovals.mockResolvedValue(
        mockPendingResults as any,
      );

      // Act
      await handler.execute(query);

      // Assert
      expect(repository.findPendingApprovals).toHaveBeenCalledWith({
        page: 1,
        limit: 10,
        sortBy: 'requestDate',
        sortOrder: 'ASC',
      });
    });

    it('should return empty list when no pending requests', async () => {
      // Arrange
      const query = new GetPendingFundingApprovalsQuery();
      repository.findPendingApprovals.mockResolvedValue({
        data: [],
        total: 0,
        page: 1,
        limit: 10,
        totalPages: 0,
      });

      // Act
      const result = await handler.execute(query);

      // Assert
      expect(result.items).toHaveLength(0);
      expect(result.total).toBe(0);
    });

    it('should map request data to list items correctly', async () => {
      // Arrange
      const query = new GetPendingFundingApprovalsQuery();
      repository.findPendingApprovals.mockResolvedValue(
        mockPendingResults as any,
      );

      // Act
      const result = await handler.execute(query);

      // Assert
      const firstItem = result.items[0];
      expect(firstItem.id).toBe('REQ-00000001');
      expect(firstItem.accountId).toBe('ACC-00000001');
      expect(firstItem.accountName).toBe('Test Account');
      expect(firstItem.amount).toBe('10000');
      expect(firstItem.currency).toBe('SGD');
      expect(firstItem.attachmentName).toBe('REQ-00000001.pdf');
      expect(firstItem.requestDate).toEqual(mockRequestDate);
      expect(firstItem.createdAt).toEqual(mockCreatedAt);
    });
  });
});
