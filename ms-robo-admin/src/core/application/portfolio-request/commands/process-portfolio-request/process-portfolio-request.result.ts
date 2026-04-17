import { AccountRequestEntity } from '@persistence/entities/account/account-request.entity';

/**
 * Result of processing a portfolio request
 */
export class ProcessPortfolioRequestResult {
  constructor(
    /**
     * The updated portfolio request entity
     */
    public readonly request: AccountRequestEntity,
    /**
     * The portfolio ID that was assigned
     */
    public readonly assignedPortfolioId: string,
    /**
     * Timestamp when processing completed
     */
    public readonly processedAt: Date,
  ) {}
}
