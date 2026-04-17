import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { TrCodeAccountEntity } from '@persistence/entities';
import { AccountEntity } from '@persistence/entities/account/account.entity';
import { TrCodeAccountRepository } from '../abstracts/tr-code-account.repository';

@Injectable()
export class TrCodeAccountRelationalRepository
  implements TrCodeAccountRepository
{
  constructor(
    @InjectRepository(TrCodeAccountEntity)
    private readonly repository: Repository<TrCodeAccountEntity>,
    @InjectRepository(AccountEntity)
    private readonly accountRepository: Repository<AccountEntity>,
  ) {}

  async findByTrCodeId(trCodeId: string): Promise<TrCodeAccountEntity[]> {
    return this.repository.find({
      where: { trCodeId },
      relations: ['account'],
    });
  }

  async findByAccountId(accountId: string): Promise<TrCodeAccountEntity[]> {
    return this.repository.find({
      where: { accountId },
      relations: ['trCode'],
    });
  }

  async findAccountsByAgentId(agentId: string): Promise<AccountEntity[]> {
    return this.accountRepository
      .createQueryBuilder('account')
      .innerJoin('tr_code_accounts', 'tca', 'tca.account_id = account.id')
      .innerJoin('tr_codes', 'tc', 'tc.id = tca.tr_code_id')
      .where('tc.agent_id = :agentId', { agentId })
      .orderBy('account.name', 'ASC')
      .getMany();
  }

  async create(
    data: Partial<TrCodeAccountEntity>,
  ): Promise<TrCodeAccountEntity> {
    const entity = this.repository.create(data);
    return this.repository.save(entity);
  }

  async delete(id: string): Promise<void> {
    await this.repository.delete(id);
  }

  async deleteByTrCodeAndAccount(
    trCodeId: string,
    accountId: string,
  ): Promise<void> {
    await this.repository.delete({ trCodeId, accountId });
  }
}
