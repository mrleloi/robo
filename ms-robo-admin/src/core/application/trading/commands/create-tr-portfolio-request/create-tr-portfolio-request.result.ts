import { AccountRequestEntity } from '@persistence/entities/account/account-request.entity';

/**
 * Result of creating a TR portfolio request.
 */
export class CreateTrPortfolioRequestResult {
  constructor(public readonly request: AccountRequestEntity) {}
}
