import { Inject, Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ModuleRef } from '@nestjs/core';
import { SchedulerRegistry } from '@nestjs/schedule';
import { CronJob } from 'cron';
import type { AllConfigType } from '@infrastructure/config';
import type { UserRepositoryPort } from '@core/application/identity/ports/user-repository.port';
import { SystemParameterRepository } from '@persistence/repositories/abstracts/system-parameter.repository';
import { RoleRepository } from '@persistence/repositories/abstracts/role.repository';
import { CompanyRepository } from '@persistence/repositories/abstracts/organization.repository';
import { Sus8DataPort, Sus8Account } from '../ports/sus8-data.port';
import { KeycloakAdminPort } from '../ports/keycloak-admin.port';
import type { OnboardingApiPort } from '../ports/onboarding-api.port';
import {
  USER_REPOSITORY,
  SUS8_DATA_PORT,
  KEYCLOAK_ADMIN_PORT,
  ONBOARDING_API_PORT,
} from '@shared/constants/injection-tokens';

@Injectable()
export class UserSyncService implements OnModuleInit {
  private readonly logger = new Logger(UserSyncService.name);

  private syncEnabled = false;
  private syncCron = '';
  private syncChunkSize = 1000;
  private defaultPassword = '';

  private cachedDefaultRoleId: string | null = null;
  private cachedDefaultCompanyId: string | null = null;

  constructor(
    @Inject(SUS8_DATA_PORT)
    private readonly sus8Data: Sus8DataPort,
    @Inject(KEYCLOAK_ADMIN_PORT)
    private readonly keycloakAdmin: KeycloakAdminPort,
    @Inject(ONBOARDING_API_PORT)
    private readonly onboardingApi: OnboardingApiPort,
    @Inject(USER_REPOSITORY)
    private readonly userRepository: UserRepositoryPort,
    private readonly systemParameterRepository: SystemParameterRepository,
    private readonly roleRepository: RoleRepository,
    private readonly companyRepository: CompanyRepository,
    private readonly moduleRef: ModuleRef,
  ) {}

  onModuleInit(): void {
    const configService = this.moduleRef.get<ConfigService<AllConfigType>>(
      ConfigService,
      { strict: false },
    );
    this.syncEnabled = configService.getOrThrow('sus8.syncEnabled', {
      infer: true,
    });
    this.syncCron = configService.getOrThrow('sus8.syncCron', { infer: true });
    this.syncChunkSize = configService.getOrThrow('sus8.syncChunkSize', {
      infer: true,
    });
    this.defaultPassword = configService.getOrThrow('sus8.defaultPassword', {
      infer: true,
    });

    if (!this.syncEnabled) {
      this.logger.log('SUS8 user sync is disabled');
      return;
    }

    const schedulerRegistry = this.moduleRef.get(SchedulerRegistry, {
      strict: false,
    });
    const job = new CronJob(this.syncCron, () => this.handleUserSync());
    schedulerRegistry.addCronJob('sus8-user-sync', job);
    job.start();

    this.logger.log(`SUS8 user sync scheduled: ${this.syncCron}`);
  }

  async handleUserSync(options?: { limit?: number }): Promise<void> {
    const limit = options?.limit;
    const limitInfo = limit ? ', limit: ' + limit : '';
    this.logger.log(
      `SUS8 user sync started (chunk size: ${this.syncChunkSize}${limitInfo})`,
    );

    const seenEmails = new Set<string>();
    const stats = {
      totalFetched: 0,
      created: 0,
      updated: 0,
      skipped: 0,
      errors: 0,
    };
    let offset = 0;

    while (true) {
      if (limit && stats.totalFetched >= limit) break;

      const chunkSize = limit
        ? Math.min(this.syncChunkSize, limit - stats.totalFetched)
        : this.syncChunkSize;
      const chunk = await this.fetchChunkSafe(offset, chunkSize);
      if (!chunk || chunk.length === 0) break;

      stats.totalFetched += chunk.length;
      const uniqueInChunk = this.deduplicateChunk(chunk, seenEmails);
      await this.processChunk(uniqueInChunk, stats);

      this.logger.log(
        `Chunk processed (offset=${offset}, fetched=${chunk.length}, unique=${uniqueInChunk.length})`,
      );

      if (chunk.length < chunkSize) break;
      offset += chunkSize;
    }

    await this.saveLastSyncTime(new Date());

    this.logger.log(
      `SUS8 user sync completed. Fetched: ${stats.totalFetched}, Created: ${stats.created}, Updated: ${stats.updated}, Skipped: ${stats.skipped}, Errors: ${stats.errors}`,
    );
  }

  private async fetchChunkSafe(
    offset: number,
    chunkSize?: number,
  ): Promise<Sus8Account[] | null> {
    try {
      return await this.sus8Data.fetchAccountChunk(
        chunkSize ?? this.syncChunkSize,
        offset,
      );
    } catch (error) {
      this.logger.error(
        `Failed to fetch chunk at offset ${offset}: ${error instanceof Error ? error.message : String(error)}`,
      );
      return null;
    }
  }

  private async processChunk(
    accounts: Sus8Account[],
    stats: {
      created: number;
      updated: number;
      skipped: number;
      errors: number;
    },
  ): Promise<void> {
    for (const account of accounts) {
      try {
        const result = await this.processAccount(account);
        if (result === 'created') stats.created++;
        else if (result === 'updated') stats.updated++;
        else stats.skipped++;
      } catch (error) {
        stats.errors++;
        this.logger.error(
          `Failed to process SUS8 account ${account.accountNo}: ${this.formatError(error)}`,
        );
      }
    }
  }

  private formatError(error: unknown): string {
    if (error && typeof error === 'object' && 'response' in error) {
      const resp = (error as Record<string, unknown>).response;
      if (resp && typeof resp === 'object') {
        const r = resp as Record<string, unknown>;
        return `status=${r.status} body=${JSON.stringify(r.data)}`;
      }
    }
    if (error instanceof Error) return error.message;
    return String(error);
  }

  private deduplicateChunk(
    chunk: Sus8Account[],
    seenEmails: Set<string>,
  ): Sus8Account[] {
    const unique: Sus8Account[] = [];
    for (const account of chunk) {
      if (!account.email) continue;
      const emailLower = account.email.toLowerCase().trim();
      if (!seenEmails.has(emailLower)) {
        seenEmails.add(emailLower);
        unique.push(account);
      }
    }
    return unique;
  }

  private async processAccount(
    account: Sus8Account,
  ): Promise<'created' | 'updated' | 'skipped'> {
    if (!account.email) return 'skipped';

    const existingUser =
      (await this.userRepository.findByUsername(account.accountNo)) ??
      (await this.userRepository.findByEmail(account.email));

    if (existingUser) {
      return this.updateUser(existingUser.id, account);
    }

    return this.createUser(account);
  }

  private async createUser(
    account: Sus8Account,
  ): Promise<'created' | 'skipped'> {
    const email = account.email!.toLowerCase().trim();
    const username = account.accountNo;
    const firstName = account.customerFullName ?? account.accountFullName;

    const mobileNumber =
      [account.phoneCountry, account.phone].filter(Boolean).join('') ||
      account.accountNo;

    const roleId = await this.getDefaultRoleId();
    const companyId = await this.getDefaultCompanyId();

    // Step 1: Insert user into DB first (keycloakSubjectId is null for now)
    const user = await this.userRepository.create({
      username,
      keycloakSubjectId: null,
      email,
      referenceId: account.accountNo,
      roleId,
      firstName: firstName ?? null,
      lastName: null,
      companyId,
    });

    // Step 2: Call Onboarding API — rollback DB insert on failure
    try {
      const result = await this.onboardingApi.registerUser({
        loginId: username,
        nric: account.idNumber ?? '',
        email,
        mobile_number: mobileNumber,
      });

      if (result.action === 'reject') {
        this.logger.warn(
          `Onboarding API rejected ${username}: rule=${result.rule}, reason=${result.reason}. Rolling back.`,
        );
        await this.userRepository.hardDelete(user.id);
        return 'skipped';
      }

      this.logger.log(
        `Onboarding API ${result.action} for ${username} (request_id=${result.requestId})`,
      );
    } catch (error) {
      this.logger.error(
        `Onboarding API failed for ${username}. Rolling back DB insert.`,
      );
      await this.userRepository.hardDelete(user.id);
      throw error;
    }

    this.logger.log(`Created local user for ${username}`);
    return 'created';
  }

  private async updateUser(
    userId: string,
    account: Sus8Account,
  ): Promise<'updated' | 'skipped'> {
    const firstName = account.customerFullName ?? account.accountFullName;

    const updates: Record<string, unknown> = {};
    if (firstName) updates.firstName = firstName;

    if (Object.keys(updates).length === 0) return 'skipped';

    await this.userRepository.update(userId, updates);
    this.logger.log(
      `Updated local user ${userId} for account ${account.accountNo}`,
    );
    return 'updated';
  }

  private async getDefaultRoleId(): Promise<string> {
    if (this.cachedDefaultRoleId) return this.cachedDefaultRoleId;

    const role = await this.roleRepository.findByName('user');
    if (!role) throw new Error('Default role "user" not found');
    this.cachedDefaultRoleId = role.id;
    return role.id;
  }

  private async getDefaultCompanyId(): Promise<string> {
    if (this.cachedDefaultCompanyId) return this.cachedDefaultCompanyId;

    const companies = await this.companyRepository.findAll();
    if (!companies.length) throw new Error('No company found in the system');
    const sorted = [...companies].sort(
      (a, b) =>
        new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
    );
    this.cachedDefaultCompanyId = sorted[0].id;
    return sorted[0].id;
  }

  private async saveLastSyncTime(time: Date): Promise<void> {
    const existing = await this.systemParameterRepository.findByTypeAndCode(
      'Sync',
      'SUS8_LAST_SYNC_TIME',
    );
    if (existing) {
      await this.systemParameterRepository.update(existing.id, {
        value: time.toISOString(),
      });
    } else {
      await this.systemParameterRepository.create({
        type: 'Sync',
        code: 'SUS8_LAST_SYNC_TIME',
        value: time.toISOString(),
        description: 'Last successful SUS8 user sync timestamp',
      });
    }
  }
}
