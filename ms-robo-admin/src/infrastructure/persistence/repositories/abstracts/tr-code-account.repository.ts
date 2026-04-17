import { TrCodeAccountEntity } from '@persistence/entities';
import { AccountEntity } from '@persistence/entities/account/account.entity';

/**
 * Abstract repository for TrCodeAccount entities.
 * TrCodeAccount is a join entity linking TR Codes to Accounts.
 */
export abstract class TrCodeAccountRepository {
  abstract findByTrCodeId(trCodeId: string): Promise<TrCodeAccountEntity[]>;
  abstract findByAccountId(accountId: string): Promise<TrCodeAccountEntity[]>;
  abstract findAccountsByAgentId(agentId: string): Promise<AccountEntity[]>;
  abstract create(
    data: Partial<TrCodeAccountEntity>,
  ): Promise<TrCodeAccountEntity>;
  abstract delete(id: string): Promise<void>;
  abstract deleteByTrCodeAndAccount(
    trCodeId: string,
    accountId: string,
  ): Promise<void>;
}
