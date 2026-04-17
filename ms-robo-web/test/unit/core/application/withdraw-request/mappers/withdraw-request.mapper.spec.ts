import { WithdrawRequestMapper } from '@core/application/withdraw-request/mappers';
import {
  AccountRequestStatus,
  AccountRequestType,
} from '@persistence/entities/enums';
import { Decimal } from 'decimal.js';

describe('WithdrawRequestMapper', () => {
  const baseRequest = {
    id: 'REQ001',
    accountId: 'ACC001',
    requesterId: 'USR001',
    requester: { firstName: 'John', lastName: 'Doe' },
    requestType: AccountRequestType.FUND_WITHDRAWAL,
    requestDate: new Date('2026-01-21'),
    status: AccountRequestStatus.PENDING_APPROVAL,
    amount: new Decimal('1000.00'),
    currency: 'USD',
    details: { bankName: 'Test Bank' },
    expiresAt: new Date('2026-02-21'),
    createdAt: new Date('2026-01-21'),
    updatedAt: new Date('2026-01-21'),
    approverId: null,
    approver: null,
    approvedAt: null,
    rejectionReason: null,
    processedAt: null,
  };

  describe('toListItem', () => {
    it('should map entity to list item with basic fields', () => {
      const result = WithdrawRequestMapper.toListItem(baseRequest as any);

      expect(result.id).toBe('REQ001');
      expect(result.accountId).toBe('ACC001');
      expect(result.requesterId).toBe('USR001');
      expect(result.requesterName).toBe('John Doe');
      expect(result.status).toBe(AccountRequestStatus.PENDING_APPROVAL);
      expect(result.amount).toBe('1000');
    });

    it('should handle null requester', () => {
      const request = { ...baseRequest, requester: null, requesterId: null };
      const result = WithdrawRequestMapper.toListItem(request as any);

      expect(result.requesterId).toBe('');
      expect(result.requesterName).toBeUndefined();
    });
  });

  describe('toDetailedListItem', () => {
    it('should include approval fields', () => {
      const request = {
        ...baseRequest,
        approverId: 'ADMIN001',
        approver: { firstName: 'Admin', lastName: 'User' },
        approvedAt: new Date('2026-01-22'),
        rejectionReason: null,
        processedAt: new Date('2026-01-22'),
      };
      const result = WithdrawRequestMapper.toDetailedListItem(request as any);

      expect(result.approverId).toBe('ADMIN001');
      expect(result.approverName).toBe('Admin User');
      expect(result.approvedAt).toEqual(new Date('2026-01-22'));
      expect(result.processedAt).toEqual(new Date('2026-01-22'));
    });
  });
});
