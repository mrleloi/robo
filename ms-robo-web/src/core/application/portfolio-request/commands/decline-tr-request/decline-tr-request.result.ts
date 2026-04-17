import { AccountRequestEntity } from '@persistence/entities/account/account-request.entity';

/**
 * Result of declining a TR portfolio request.
 */
export class DeclineTrRequestResult {
  constructor(
    public readonly request: AccountRequestEntity,
    public readonly reason?: string,
  ) {}
}
