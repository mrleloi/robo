import { AccountRequestEntity } from '@persistence/entities/account/account-request.entity';

/**
 * Result of creating an admin-initiated portfolio request
 */
export class CreateAdminPortfolioRequestResult {
  constructor(
    /**
     * The created portfolio request entity
     */
    public readonly request: AccountRequestEntity,
    /**
     * Target user ID
     */
    public readonly targetUserId: string,
    /**
     * Suggested portfolio ID
     */
    public readonly suggestedPortfolioId: string,
    /**
     * Suggested risk level
     */
    public readonly suggestedRiskLevel: string,
    /**
     * Status indicating user confirmation is pending
     */
    public readonly awaitingUserConfirmation: boolean,
  ) {}
}
