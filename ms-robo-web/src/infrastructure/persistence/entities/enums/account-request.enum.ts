export enum AccountRequestType {
  FUND_WITHDRAWAL = 'fund_withdrawal',
  FUND_DEPOSIT = 'fund_deposit',
  REQUEST_CANCELLATION = 'request_cancellation',
  INVESTMENT_REDEMPTION = 'investment_redemption',
  PORTFOLIO_ASSIGNMENT = 'portfolio_assignment',
  PORTFOLIO_CHANGE = 'portfolio_change',
}

export enum AccountRequestStatus {
  DRAFT = 'draft',
  PENDING_USER_CONFIRMATION = 'pending_user_confirmation',
  PENDING_APPROVAL = 'pending_approval',
  APPROVED = 'approved',
  REJECTED = 'rejected',
  PROCESSING = 'processing',
  COMPLETED = 'completed',
  CANCELLED = 'cancelled',
  FAILED = 'failed',
}

/**
 * Withdrawal methods for fund withdrawals
 */
export enum WithdrawalMethod {
  BANK_TRANSFER = 'bank_transfer',
  CHEQUE = 'cheque',
  CASH = 'cash',
}

/**
 * Redemption types for investment redemption
 */
export enum RedemptionType {
  FULL = 'full',
  PARTIAL = 'partial',
}
