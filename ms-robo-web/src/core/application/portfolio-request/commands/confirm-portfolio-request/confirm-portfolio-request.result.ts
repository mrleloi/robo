import { AccountRequestEntity } from '@persistence/entities/account/account-request.entity';

/**
 * Result of confirming a portfolio request
 */
export class ConfirmPortfolioRequestResult {
  constructor(
    /**
     * The updated portfolio request entity
     */
    public readonly request: AccountRequestEntity,
    /**
     * The new status after confirmation (auto-approved → auto-processed)
     */
    public readonly newStatus: string,
    /**
     * Timestamp of confirmation
     */
    public readonly confirmedAt: Date,
    /**
     * The newly created portfolio ID (if auto-process succeeded)
     */
    public readonly assignedPortfolioId?: string,
  ) {}
}
