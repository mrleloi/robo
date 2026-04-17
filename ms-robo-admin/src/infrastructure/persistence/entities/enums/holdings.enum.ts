export enum HoldingStatus {
  ACTIVE = 'active',
  SOLD = 'sold',
  TRANSFERRED = 'transferred',
  MATURED = 'matured',
}

export enum CorporateActionType {
  DIVIDEND = 'dividend',
  STOCK_DIVIDEND = 'stock_dividend',
  STOCK_SPLIT = 'stock_split',
  CONSOLIDATION = 'consolidation',
  RIGHTS_ISSUE = 'rights_issue',
  BONUS_ISSUE = 'bonus_issue',
  MERGER = 'merger',
  ACQUISITION = 'acquisition',
}

export enum MovementType {
  CREDIT = 'credit',
  DEBIT = 'debit',
}

export enum TransactionType {
  BUY = 'buy',
  SELL = 'sell',
  DIVIDEND = 'dividend',
  INTEREST = 'interest',
  TRANSFER = 'transfer',
  DEPOSIT = 'deposit',
  WITHDRAWAL = 'withdrawal',
  FEE = 'fee',
  TAX = 'tax',
}

export enum TradeSource {
  BLOOMBERG = 'bloomberg',
  REUTERS = 'reuters',
  INTERNAL = 'internal',
  MANUAL = 'manual',
}

export enum OrderStatus {
  NEW = 'new',
  PENDING = 'pending',
  PARTIAL_FILL = 'partial_fill',
  FILLED = 'filled',
  CANCELLED = 'cancelled',
  REJECTED = 'rejected',
  EXPIRED = 'expired',
}

export enum RiskLevel {
  LOW = 'low',
  MEDIUM = 'medium',
  HIGH = 'high',
}
