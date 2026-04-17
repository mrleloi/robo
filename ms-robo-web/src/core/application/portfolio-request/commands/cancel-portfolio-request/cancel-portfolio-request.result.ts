import { AccountRequestEntity } from '@persistence/entities/account/account-request.entity';

/**
 * Result of cancelling a portfolio request
 */
export class CancelPortfolioRequestResult {
  constructor(
    /**
     * The updated portfolio request entity
     */
    public readonly request: AccountRequestEntity,
  ) {}
}
