import { AccountRequestEntity } from '@persistence/entities/account/account-request.entity';

/**
 * Result of creating a portfolio request
 */
export class CreatePortfolioRequestResult {
  constructor(
    /**
     * The created portfolio request entity
     */
    public readonly request: AccountRequestEntity,
    /**
     * Request type (assignment or change)
     */
    public readonly requestType: 'assignment' | 'change',
    /**
     * Suggested portfolio code
     */
    public readonly suggestedPortfolioCode: string,
    /**
     * Suggested risk level
     */
    public readonly suggestedRiskLevel: string,
  ) {}
}
