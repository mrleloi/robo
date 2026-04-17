import { Injectable } from '@nestjs/common';
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { UpdateAccountCommand } from './update-account.command';
import { AccountRepository } from '@persistence/repositories/abstracts';
import type { AccountEntity } from '@persistence/entities';
import {
  AccountNotFoundError,
  AccountAccessDeniedError,
} from '@core/domain/account/errors';

@Injectable()
@CommandHandler(UpdateAccountCommand)
export class UpdateAccountHandler
  implements ICommandHandler<UpdateAccountCommand, AccountEntity>
{
  constructor(private readonly accountRepository: AccountRepository) {}

  async execute(command: UpdateAccountCommand): Promise<AccountEntity> {
    // Check if user owns the account
    const isOwner = await this.accountRepository.isOwnedByUser(
      command.accountId,
      command.userId,
    );

    if (!isOwner) {
      // Check if account exists at all
      const exists = await this.accountRepository.findById(command.accountId);
      if (!exists) {
        throw new AccountNotFoundError(command.accountId);
      }
      throw new AccountAccessDeniedError(command.accountId);
    }

    const updateData: Partial<AccountEntity> = {};

    if (command.name !== undefined) {
      updateData.name = command.name;
    }
    if (command.bankInfo?.bankAccountNumber !== undefined) {
      updateData.bankAccountNumber = command.bankInfo.bankAccountNumber;
    }
    if (command.bankInfo?.bankName !== undefined) {
      updateData.bankName = command.bankInfo.bankName;
    }
    if (command.bankInfo?.bankCode !== undefined) {
      updateData.bankCode = command.bankInfo.bankCode;
    }
    if (command.bankInfo?.beneficiaryName !== undefined) {
      updateData.beneficiaryName = command.bankInfo.beneficiaryName;
    }
    if (command.updatedBy !== undefined) {
      updateData.updatedBy = command.updatedBy;
    }
    if (command.updatedIp !== undefined) {
      updateData.updatedIp = command.updatedIp;
    }

    return this.accountRepository.update(command.accountId, updateData);
  }
}
