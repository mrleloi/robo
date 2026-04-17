/**
 * Shared account request enums matching backend values (lowercase).
 *
 * These mirror the PostgreSQL enum values returned by the API.
 * Individual domain types (withdrawRequest, fundingRequest, portfolioRequest)
 * reference these shared enums.
 */

export const ACCOUNT_REQUEST_TYPES = {
  FUND_WITHDRAWAL: 'fund_withdrawal',
  FUND_DEPOSIT: 'fund_deposit',
  REQUEST_CANCELLATION: 'request_cancellation',
  INVESTMENT_REDEMPTION: 'investment_redemption',
  PORTFOLIO_ASSIGNMENT: 'portfolio_assignment',
  PORTFOLIO_CHANGE: 'portfolio_change',
} as const;

export type AccountRequestType = (typeof ACCOUNT_REQUEST_TYPES)[keyof typeof ACCOUNT_REQUEST_TYPES];

export const ACCOUNT_REQUEST_STATUS = {
  DRAFT: 'draft',
  PENDING_USER_CONFIRMATION: 'pending_user_confirmation',
  PENDING_APPROVAL: 'pending_approval',
  APPROVED: 'approved',
  REJECTED: 'rejected',
  PROCESSING: 'processing',
  COMPLETED: 'completed',
  CANCELLED: 'cancelled',
  FAILED: 'failed',
} as const;

export type AccountRequestStatus =
  (typeof ACCOUNT_REQUEST_STATUS)[keyof typeof ACCOUNT_REQUEST_STATUS];
