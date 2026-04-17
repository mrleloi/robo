import { FundingRequestMapper } from '@core/application/funding-request/mappers';
import {
  AccountRequestStatus,
  AccountRequestType,
} from '@persistence/entities/enums';
import { Decimal } from 'decimal.js';

describe('FundingRequestMapper', () => {
  const baseRequest = {
    id: 'REQ001',
    accountId: 'ACC001',
    account: { name: 'Test Account' },
    requestType: AccountRequestType.FUND_DEPOSIT,
    requestDate: new Date('2026-01-21'),
    status: AccountRequestStatus.PENDING_APPROVAL,
    amount: new Decimal('5000.00'),
    currency: 'USD',
    details: {
      attachmentKey: 'uploads/proof.pdf',
      attachmentName: 'proof-of-transfer.pdf',
      attachmentType: 'application/pdf',
      attachmentSize: 12345,
    },
    createdAt: new Date('2026-01-21'),
  };

  describe('toListItem', () => {
    it('should map entity to list item with all fields', () => {
      const result = FundingRequestMapper.toListItem(baseRequest as any);

      expect(result.id).toBe('REQ001');
      expect(result.accountId).toBe('ACC001');
      expect(result.accountName).toBe('Test Account');
      expect(result.status).toBe(AccountRequestStatus.PENDING_APPROVAL);
      expect(result.amount).toBe('5000');
      expect(result.currency).toBe('USD');
      expect(result.attachmentName).toBe('proof-of-transfer.pdf');
    });

    it('should handle null account', () => {
      const request = { ...baseRequest, account: null };
      const result = FundingRequestMapper.toListItem(request as any);

      expect(result.accountName).toBeUndefined();
    });

    it('should handle null details', () => {
      const request = { ...baseRequest, details: null };
      const result = FundingRequestMapper.toListItem(request as any);

      expect(result.attachmentName).toBeUndefined();
    });

    it('should handle null amount and currency', () => {
      const request = { ...baseRequest, amount: null, currency: null };
      const result = FundingRequestMapper.toListItem(request as any);

      expect(result.amount).toBeUndefined();
      expect(result.currency).toBeUndefined();
    });
  });
});
