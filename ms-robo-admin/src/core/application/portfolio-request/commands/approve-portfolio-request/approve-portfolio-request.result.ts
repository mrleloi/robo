import { AccountRequestEntity } from '@persistence/entities/account/account-request.entity';

/**
 * Result of approving a portfolio request
 */
export class ApprovePortfolioRequestResult {
  constructor(
    /**
     * The updated portfolio request entity
     */
    public readonly request: AccountRequestEntity,
    /**
     * Timestamp of approval
     */
    public readonly approvedAt: Date,
  ) {}
}
