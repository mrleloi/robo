import {
  Entity,
  PrimaryColumn,
  Column,
  ManyToOne,
  JoinColumn,
  Index,
  Relation,
} from 'typeorm';
import { Decimal } from 'decimal.js';
import { AuditableEntity } from '../base/auditable.entity';
import { DecimalTransformer } from '../../transformers/decimal.transformer';
import {
  AccountRequestType,
  AccountRequestStatus,
} from '../enums/account-request.enum';
import type { AccountEntity } from './account.entity';
import type { UserEntity } from '../identity/user.entity';

/**
 * Type-specific details for fund withdrawal requests
 */
export interface FundWithdrawalDetails {
  bankAccountNumber: string;
  bankName: string;
  bankCode: string;
  beneficiaryName: string;
  withdrawalMethod: 'bank_transfer' | 'cheque' | 'cash';
  purpose?: string;
}

/**
 * Type-specific details for request cancellation
 */
export interface RequestCancellationDetails {
  originalRequestId: string;
  originalRequestType: string;
  cancellationReason: string;
}

/**
 * Type-specific details for investment redemption
 */
export interface InvestmentRedemptionDetails {
  holdingId: string;
  instrumentId: string;
  instrumentName: string;
  quantity: number;
  redemptionType: 'full' | 'partial';
  estimatedValue?: number;
  settlementCurrency: string;
}

/**
 * Risk profile information from questionnaire scoring
 */
export interface RiskProfileInfo {
  type: string; // AGGRESSIVE | BALANCED | CONSERVATIVE
  score: number;
  isOverridden: boolean;
}

/**
 * Type-specific details for portfolio assignment/change requests
 */
export interface PortfolioAssignmentDetails {
  requestType: 'assignment' | 'change';
  initiatedBy: 'user' | 'admin' | 'tr';
  targetUserId?: string;
  submissionId?: string;

  // Current portfolio (null for initial assignment)
  currentPortfolioId: string | null;
  currentRiskLevel: string | null;

  // Suggested/Target portfolio
  suggestedPortfolioId: string;
  suggestedRiskLevel: string;

  // Risk profile from scoring
  riskProfile: RiskProfileInfo;

  reason?: string;
  userConfirmedAt?: string;
}

/**
 * Type-specific details for fund deposit requests
 * Stores proof-of-transfer attachment information
 */
export interface FundDepositDetails {
  /** Storage object key for the uploaded attachment */
  attachmentKey: string;
  /** Original filename of the attachment */
  attachmentName: string;
  /** MIME type of the attachment (image/jpeg, application/pdf, etc.) */
  attachmentType: string;
  /** File size in bytes */
  attachmentSize: number;
}

/**
 * Union type for all request details
 */
export type AccountRequestDetails =
  | FundWithdrawalDetails
  | FundDepositDetails
  | RequestCancellationDetails
  | InvestmentRedemptionDetails
  | PortfolioAssignmentDetails
  | Record<string, any>;

/**
 * TrnAccRequest - Account request entity.
 * Stores requests related to accounts (e.g., withdrawal, deposit, transfer).
 *
 * Aligned with UTrade Robo: TrnAccRequest
 */
@Entity('account_requests')
export class AccountRequestEntity extends AuditableEntity {
  @PrimaryColumn({ type: 'varchar', length: 20 })
  id: string;

  @Index('idx_acc_req_account')
  @Column({ name: 'account_id', type: 'varchar', length: 20 })
  accountId: string;

  @Index('idx_acc_req_requester')
  @Column({ name: 'requester_id', type: 'varchar', length: 20, nullable: true })
  requesterId: string | null;

  @Index('idx_acc_req_request_type')
  @Column({ name: 'request_type', type: 'varchar', length: 30 })
  requestType: string | AccountRequestType;

  @Column({ name: 'request_date', type: 'timestamp' })
  requestDate: Date;

  @Index('idx_acc_req_status')
  @Column({ type: 'varchar', length: 30 })
  status: string | AccountRequestStatus;

  @Column({
    type: 'numeric',
    precision: 25,
    scale: 7,
    nullable: true,
    transformer: new DecimalTransformer(),
  })
  amount: Decimal | null;

  @Column({ type: 'varchar', length: 5, nullable: true })
  currency: string | null;

  @Column({ type: 'jsonb', nullable: true })
  details: AccountRequestDetails | null;

  // Approval workflow fields
  @Column({ name: 'approver_id', type: 'varchar', length: 20, nullable: true })
  approverId: string | null;

  @Column({ name: 'approved_at', type: 'timestamp', nullable: true })
  approvedAt: Date | null;

  @Column({ name: 'rejection_reason', type: 'text', nullable: true })
  rejectionReason: string | null;

  // Processing fields
  @Column({ name: 'processed_at', type: 'timestamp', nullable: true })
  processedAt: Date | null;

  @Column({ name: 'expires_at', type: 'timestamp', nullable: true })
  expiresAt: Date | null;

  // Relationships
  @ManyToOne('AccountEntity', 'requests')
  @JoinColumn({ name: 'account_id' })
  account?: Relation<AccountEntity>;

  @ManyToOne('UserEntity', 'requestedAccountRequests')
  @JoinColumn({ name: 'requester_id' })
  requester?: Relation<UserEntity>;

  @ManyToOne('UserEntity', 'approvedAccountRequests')
  @JoinColumn({ name: 'approver_id' })
  approver?: Relation<UserEntity>;
}
