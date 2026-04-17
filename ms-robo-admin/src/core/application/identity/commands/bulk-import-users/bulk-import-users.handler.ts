import { Inject, Injectable } from '@nestjs/common';
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import {
  BulkImportUsersCommand,
  UserImportRow,
} from './bulk-import-users.command';
import {
  BulkImportUsersResult,
  BulkImportUserError,
} from './bulk-import-users.result';
import {
  USER_REPOSITORY,
  PASSWORD_HASHER,
} from '@shared/constants/injection-tokens';
import type { UserRepositoryPort } from '../../ports/user-repository.port';
import type { PasswordHasherPort } from '../../ports/password-hasher.port';

@Injectable()
@CommandHandler(BulkImportUsersCommand)
export class BulkImportUsersHandler
  implements ICommandHandler<BulkImportUsersCommand, BulkImportUsersResult>
{
  constructor(
    @Inject(USER_REPOSITORY)
    private readonly userRepository: UserRepositoryPort,
    @Inject(PASSWORD_HASHER)
    private readonly passwordHasher: PasswordHasherPort,
  ) {}

  async execute(
    command: BulkImportUsersCommand,
  ): Promise<BulkImportUsersResult> {
    const result: BulkImportUsersResult = {
      total: command.users.length,
      created: 0,
      updated: 0,
      failed: 0,
      errors: [],
    };

    for (let i = 0; i < command.users.length; i++) {
      const row = command.users[i];
      const rowNumber = i + 1;

      const validationErrors = this.validateRow(row, rowNumber);
      if (validationErrors.length > 0) {
        result.errors.push(...validationErrors);
        result.failed++;
        continue;
      }

      await this.processRow(row, rowNumber, command.mode, result);
    }

    return result;
  }

  private async processRow(
    row: UserImportRow,
    rowNumber: number,
    mode: string,
    result: BulkImportUsersResult,
  ): Promise<void> {
    try {
      const wasUpdated = await this.tryUpsertExistingUser(row, mode);
      if (wasUpdated) {
        result.updated++;
        return;
      }

      await this.createNewUser(row);
      result.created++;
    } catch (error) {
      result.errors.push({
        row: rowNumber,
        message: error instanceof Error ? error.message : 'Unknown error',
      });
      result.failed++;
    }
  }

  private async tryUpsertExistingUser(
    row: UserImportRow,
    mode: string,
  ): Promise<boolean> {
    if (mode !== 'upsert') {
      return false;
    }

    const existing = await this.userRepository.findByUsername(row.username);
    if (!existing) {
      return false;
    }

    await this.userRepository.update(existing.id, {
      firstName: row.firstName,
      lastName: row.lastName,
      roleId: row.roleId,
    });
    return true;
  }

  private async createNewUser(row: UserImportRow): Promise<void> {
    const hashedPassword = row.password
      ? await this.passwordHasher.hash(row.password)
      : undefined;

    await this.userRepository.create({
      username: row.username.trim().toLowerCase(),
      password: hashedPassword,
      roleId: row.roleId ?? '',
      firstName: row.firstName?.trim() ?? null,
      lastName: row.lastName?.trim() ?? null,
      companyId: row.companyId,
      contactId: row.contactId ?? null,
    });
  }

  private validateRow(
    row: UserImportRow,
    rowNumber: number,
  ): BulkImportUserError[] {
    return [
      ...this.validateUsername(row, rowNumber),
      ...this.validateCompanyId(row, rowNumber),
    ];
  }

  private validateUsername(
    row: UserImportRow,
    rowNumber: number,
  ): BulkImportUserError[] {
    if (!row.username?.trim()) {
      return [
        { row: rowNumber, field: 'username', message: 'username is required' },
      ];
    }

    if (row.username.trim().length < 3) {
      return [
        {
          row: rowNumber,
          field: 'username',
          message: 'username must be at least 3 characters',
        },
      ];
    }

    return [];
  }

  private validateCompanyId(
    row: UserImportRow,
    rowNumber: number,
  ): BulkImportUserError[] {
    if (!row.companyId?.trim()) {
      return [
        {
          row: rowNumber,
          field: 'companyId',
          message: 'companyId is required',
        },
      ];
    }

    return [];
  }
}
