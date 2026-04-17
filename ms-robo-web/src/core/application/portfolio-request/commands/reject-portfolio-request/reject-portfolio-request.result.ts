import { AccountRequestEntity } from '@persistence/entities/account/account-request.entity';

/**
 * Result of rejecting a portfolio request
 */
export class RejectPortfolioRequestResult {
  constructor(
    /**
     * The updated portfolio request entity
     */
    public readonly request: AccountRequestEntity,
    /**
     * Rejection reason
     */
    public readonly reason: string,
  ) {}
}
