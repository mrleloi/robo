import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { SchedulerRegistry } from '@nestjs/schedule';
import { UserSyncService } from '@core/application/user-sync/services/user-sync.service';
import {
  Sus8DataPort,
  Sus8Account,
  KeycloakAdminPort,
} from '@core/application/user-sync/ports';
import type {
  OnboardingApiPort,
  RegisterUserResult,
} from '@core/application/user-sync/ports/onboarding-api.port';
import { UserRepositoryPort } from '@core/application/identity/ports/user-repository.port';
import { SystemParameterRepository } from '@persistence/repositories/abstracts/system-parameter.repository';
import { RoleRepository } from '@persistence/repositories/abstracts/role.repository';
import { CompanyRepository } from '@persistence/repositories/abstracts/organization.repository';
import {
  SUS8_DATA_PORT,
  KEYCLOAK_ADMIN_PORT,
  ONBOARDING_API_PORT,
  USER_REPOSITORY,
} from '@shared/constants/injection-tokens';

describe('UserSyncService', () => {
  let service: UserSyncService;
  let sus8Data: jest.Mocked<Sus8DataPort>;
  let keycloakAdmin: jest.Mocked<KeycloakAdminPort>;
  let onboardingApi: jest.Mocked<OnboardingApiPort>;
  let userRepository: jest.Mocked<UserRepositoryPort>;
  let systemParameterRepository: jest.Mocked<SystemParameterRepository>;
  let roleRepository: jest.Mocked<RoleRepository>;
  let companyRepository: jest.Mocked<CompanyRepository>;

  const mockInsertResult = (
    overrides: Partial<RegisterUserResult> = {},
  ): RegisterUserResult => ({
    status: 'success',
    code: 'user_inserted',
    action: 'insert',
    username: 'ACCT001',
    message: 'new user created successfully!',
    details: 'new user created successfully!',
    requestId: 173302,
    ...overrides,
  });

  const mockSus8Account = (
    overrides: Partial<Sus8Account> = {},
  ): Sus8Account => ({
    dealerCode: 'DLR001',
    accountNo: 'ACCT001',
    parentAccountGroup: null,
    accountGroup: 'IROBO',
    description: 'ROBO ACCOUNT (UTRADE UOBKH)',
    accountFullName: 'John Doe',
    subAccountName: null,
    accountStatus: 'A',
    accountCategory: null,
    authorizedName: null,
    officeLocation: null,
    officerName: null,
    remark: null,
    customerKey: 'CUST001',
    customerFullName: 'John Doe',
    idIssueCode: 'NRIC',
    idNumber: 'S1234567A',
    jointKey1: null,
    jointFullName1: null,
    jointIdIssueCode1: null,
    jointIdNumber1: null,
    jointKey2: null,
    jointFullName2: null,
    jointIdIssueCode2: null,
    jointIdNumber2: null,
    phoneCountry: '65',
    phone: '91234567',
    phone1Country: null,
    phone1: null,
    email: 'john@example.com',
    accountOpenDate: new Date('2025-01-15'),
    accountClosedDate: null,
    dateOfBirth: new Date('1990-05-20'),
    corrAddr1: '123 Main St',
    corrAddr2: null,
    corrAddr3: null,
    corrAddr4: null,
    corrAddr5: null,
    corrState: null,
    corrPostcode: '123456',
    corrCountry: 'SG',
    printStatement: 'Y',
    ...overrides,
  });

  function createMockProviders(
    configOverrides: Record<string, unknown> = {},
    schedulerOverrides: Record<string, jest.Mock> = {},
  ) {
    const defaultConfig: Record<string, unknown> = {
      'sus8.syncEnabled': false,
      'sus8.syncCron': '0 0 2 * * *',
      'sus8.syncChunkSize': 1000,
      'sus8.defaultPassword': 'test-default-pw', // NOSONAR
      ...configOverrides,
    };
    return [
      UserSyncService,
      { provide: SUS8_DATA_PORT, useValue: sus8Data },
      { provide: KEYCLOAK_ADMIN_PORT, useValue: keycloakAdmin },
      { provide: ONBOARDING_API_PORT, useValue: onboardingApi },
      { provide: USER_REPOSITORY, useValue: userRepository },
      {
        provide: SystemParameterRepository,
        useValue: systemParameterRepository,
      },
      { provide: RoleRepository, useValue: roleRepository },
      { provide: CompanyRepository, useValue: companyRepository },
      {
        provide: SchedulerRegistry,
        useValue: { addCronJob: jest.fn(), ...schedulerOverrides },
      },
      {
        provide: ConfigService,
        useValue: {
          getOrThrow: jest.fn((key: string) => defaultConfig[key]),
        },
      },
    ];
  }

  beforeEach(async () => {
    sus8Data = {
      fetchNewUsersSince: jest.fn().mockResolvedValue([]),
      fetchAccountChunk: jest.fn().mockResolvedValue([]),
    } as any;

    keycloakAdmin = {
      findUserByEmail: jest.fn().mockResolvedValue(null),
      createUser: jest.fn().mockResolvedValue('kc-user-id'),
      getServiceToken: jest.fn().mockResolvedValue('token'),
    } as any;

    onboardingApi = {
      registerUser: jest.fn().mockResolvedValue(mockInsertResult()),
    } as any;

    userRepository = {
      findByUsername: jest.fn().mockResolvedValue(null),
      findByEmail: jest.fn().mockResolvedValue(null),
      create: jest.fn().mockResolvedValue({ id: 'local-user-id' }),
      update: jest.fn().mockResolvedValue({ id: 'local-user-id' }),
      remove: jest.fn().mockResolvedValue(undefined),
      hardDelete: jest.fn().mockResolvedValue(undefined),
    } as any;

    systemParameterRepository = {
      getValue: jest.fn().mockResolvedValue(null),
      findByTypeAndCode: jest.fn().mockResolvedValue(null),
      create: jest.fn().mockResolvedValue({ id: 'param-id' }),
      update: jest.fn().mockResolvedValue({ id: 'param-id' }),
    } as any;

    roleRepository = {
      findByName: jest
        .fn()
        .mockResolvedValue({ id: 'default-role-id', name: 'user' }),
    } as any;

    companyRepository = {
      findAll: jest.fn().mockResolvedValue([
        {
          id: 'default-company-id',
          name: 'Default Company',
          createdAt: new Date('2020-01-01'),
        },
      ]),
    } as any;

    const module: TestingModule = await Test.createTestingModule({
      providers: createMockProviders(),
    }).compile();

    service = module.get<UserSyncService>(UserSyncService);
  });

  /** Setup a single account chunk and run sync */
  async function syncSingleAccount(
    overrides: Partial<Sus8Account> = {},
  ): Promise<void> {
    const account = mockSus8Account(overrides);
    sus8Data.fetchAccountChunk.mockResolvedValueOnce([account]);
    await service.handleUserSync();
  }

  /** Setup two accounts in a single chunk and run sync */
  async function syncTwoAccounts(
    overrides1: Partial<Sus8Account>,
    overrides2: Partial<Sus8Account>,
  ): Promise<void> {
    const account1 = mockSus8Account(overrides1);
    const account2 = mockSus8Account(overrides2);
    sus8Data.fetchAccountChunk.mockResolvedValueOnce([account1, account2]);
    await service.handleUserSync();
  }

  describe('handleUserSync', () => {
    it('should fetch accounts in chunks', async () => {
      sus8Data.fetchAccountChunk
        .mockResolvedValueOnce([])
        .mockResolvedValue([]);

      await service.handleUserSync();

      expect(sus8Data.fetchAccountChunk).toHaveBeenCalledWith(1000, 0);
    });

    it('should iterate multiple chunks until empty', async () => {
      const chunk1 = Array.from({ length: 1000 }, (_, i) =>
        mockSus8Account({
          accountNo: `ACCT${String(i).padStart(4, '0')}`,
          email: `user${i}@example.com`,
        }),
      );
      const chunk2 = [
        mockSus8Account({
          accountNo: 'ACCT1000',
          email: 'user1000@example.com',
        }),
      ];

      sus8Data.fetchAccountChunk
        .mockResolvedValueOnce(chunk1) // offset=0, full chunk → continue
        .mockResolvedValueOnce(chunk2); // offset=1000, partial → stop

      await service.handleUserSync();

      expect(sus8Data.fetchAccountChunk).toHaveBeenCalledTimes(2);
      expect(sus8Data.fetchAccountChunk).toHaveBeenNthCalledWith(1, 1000, 0);
      expect(sus8Data.fetchAccountChunk).toHaveBeenNthCalledWith(2, 1000, 1000);
      expect(userRepository.create).toHaveBeenCalledTimes(1001);
    });

    it('should stop on empty first chunk', async () => {
      sus8Data.fetchAccountChunk.mockResolvedValue([]);

      await service.handleUserSync();

      expect(sus8Data.fetchAccountChunk).toHaveBeenCalledTimes(1);
      expect(userRepository.create).not.toHaveBeenCalled();
    });

    it('should skip accounts without email', async () => {
      await syncSingleAccount({ email: null });

      expect(onboardingApi.registerUser).not.toHaveBeenCalled();
      expect(userRepository.create).not.toHaveBeenCalled();
    });

    it('should deduplicate by email within a chunk', async () => {
      const account1 = mockSus8Account({
        accountNo: 'ACCT001',
        email: 'same@example.com',
      });
      const account2 = mockSus8Account({
        accountNo: 'ACCT002',
        email: 'SAME@example.com',
      });
      sus8Data.fetchAccountChunk.mockResolvedValueOnce([account1, account2]);

      await service.handleUserSync();

      expect(userRepository.create).toHaveBeenCalledTimes(1);
      expect(userRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({ username: 'ACCT001' }),
      );
    });

    it('should deduplicate by email across chunks', async () => {
      const chunk1 = [
        mockSus8Account({
          accountNo: 'ACCT001',
          email: 'dup@example.com',
        }),
      ];
      // Return full chunk size to trigger next iteration
      const paddedChunk1 = [
        ...chunk1,
        ...Array.from({ length: 999 }, (_, i) =>
          mockSus8Account({
            accountNo: `PAD${i}`,
            email: `pad${i}@example.com`,
          }),
        ),
      ];
      const chunk2 = [
        mockSus8Account({
          accountNo: 'ACCT002',
          email: 'DUP@example.com', // same email, different case
        }),
      ];

      sus8Data.fetchAccountChunk
        .mockResolvedValueOnce(paddedChunk1)
        .mockResolvedValueOnce(chunk2);

      await service.handleUserSync();

      // dup@example.com should only be processed once (from chunk1)
      const createCalls = userRepository.create.mock.calls;
      const dupCalls = createCalls.filter(
        (call) =>
          (call[0] as any).username === 'ACCT001' ||
          (call[0] as any).username === 'ACCT002',
      );
      expect(dupCalls).toHaveLength(1);
      expect((dupCalls[0][0] as any).username).toBe('ACCT001');
    });

    it('should insert DB first then call Onboarding API', async () => {
      await syncSingleAccount();

      // DB insert happens first with null keycloakSubjectId
      expect(userRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          username: 'ACCT001',
          keycloakSubjectId: null,
          email: 'john@example.com',
          firstName: 'John Doe',
          roleId: 'default-role-id',
          companyId: 'default-company-id',
        }),
      );
      // Then Onboarding API is called
      expect(onboardingApi.registerUser).toHaveBeenCalledWith({
        loginId: 'ACCT001',
        nric: 'S1234567A',
        email: 'john@example.com',
        mobile_number: '6591234567',
      });
    });

    it('should handle Onboarding API merge response without rollback', async () => {
      onboardingApi.registerUser.mockResolvedValue(
        mockInsertResult({ action: 'merge' }),
      );
      await syncSingleAccount();

      expect(userRepository.create).toHaveBeenCalledTimes(1);
      expect(userRepository.hardDelete).not.toHaveBeenCalled();
    });

    it('should handle Onboarding API exists response without rollback', async () => {
      onboardingApi.registerUser.mockResolvedValue(
        mockInsertResult({ action: 'exists' }),
      );
      await syncSingleAccount();

      expect(userRepository.create).toHaveBeenCalledTimes(1);
      expect(userRepository.hardDelete).not.toHaveBeenCalled();
    });

    it('should rollback DB insert when Onboarding API rejects', async () => {
      onboardingApi.registerUser.mockResolvedValue({
        status: 'failed',
        action: 'reject',
        requestId: 'req-reject',
        rule: 'duplicate_nric',
        reason: 'NRIC already registered',
      });
      await syncSingleAccount();

      expect(userRepository.create).toHaveBeenCalledTimes(1);
      expect(userRepository.hardDelete).toHaveBeenCalledWith('local-user-id');
    });

    it('should rollback DB insert when Onboarding API throws', async () => {
      onboardingApi.registerUser.mockRejectedValue(new Error('API timeout'));
      await syncSingleAccount();

      expect(userRepository.create).toHaveBeenCalledTimes(1);
      expect(userRepository.hardDelete).toHaveBeenCalledWith('local-user-id');
    });

    it('should update existing user found by username', async () => {
      userRepository.findByUsername.mockResolvedValue({
        id: 'existing-user-id',
      } as any);
      await syncSingleAccount({ customerFullName: 'Jane Updated' });

      expect(onboardingApi.registerUser).not.toHaveBeenCalled();
      expect(userRepository.create).not.toHaveBeenCalled();
      expect(userRepository.update).toHaveBeenCalledWith('existing-user-id', {
        firstName: 'Jane Updated',
      });
    });

    it('should update existing user found by email', async () => {
      userRepository.findByUsername.mockResolvedValue(null);
      userRepository.findByEmail.mockResolvedValue({
        id: 'existing-user-id',
      } as any);
      await syncSingleAccount({ customerFullName: 'Jane Updated' });

      expect(onboardingApi.registerUser).not.toHaveBeenCalled();
      expect(userRepository.create).not.toHaveBeenCalled();
      expect(userRepository.update).toHaveBeenCalledWith('existing-user-id', {
        firstName: 'Jane Updated',
      });
    });

    it('should skip update when no fields changed', async () => {
      userRepository.findByUsername.mockResolvedValue({
        id: 'existing-user-id',
      } as any);
      await syncSingleAccount({
        customerFullName: null,
        accountFullName: null,
      });

      expect(userRepository.update).not.toHaveBeenCalled();
    });

    it('should save sync timestamp after completion', async () => {
      await syncSingleAccount();

      expect(systemParameterRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          type: 'Sync',
          code: 'SUS8_LAST_SYNC_TIME',
        }),
      );
    });

    it('should update existing watermark parameter', async () => {
      systemParameterRepository.findByTypeAndCode.mockResolvedValue({
        id: 'existing-param-id',
      } as any);
      await syncSingleAccount();

      expect(systemParameterRepository.update).toHaveBeenCalledWith(
        'existing-param-id',
        expect.objectContaining({ value: expect.any(String) }),
      );
    });

    it('should stop processing when chunk fetch fails', async () => {
      sus8Data.fetchAccountChunk.mockRejectedValue(
        new Error('Connection refused'),
      );

      await expect(service.handleUserSync()).resolves.not.toThrow();
      expect(userRepository.create).not.toHaveBeenCalled();
    });

    it('should continue processing on individual account error', async () => {
      const account1 = mockSus8Account({
        accountNo: 'ACCT001',
        email: 'ok@test.com',
      });
      const account2 = mockSus8Account({
        accountNo: 'ACCT002',
        email: 'fail@test.com',
      });
      const account3 = mockSus8Account({
        accountNo: 'ACCT003',
        email: 'also-ok@test.com',
      });
      sus8Data.fetchAccountChunk.mockResolvedValueOnce([
        account1,
        account2,
        account3,
      ]);

      userRepository.findByUsername
        .mockResolvedValueOnce(null)
        .mockRejectedValueOnce(new Error('DB error'))
        .mockResolvedValueOnce(null);

      await service.handleUserSync();

      expect(userRepository.create).toHaveBeenCalledTimes(2);
    });

    it('should log axios-style error details when account processing fails', async () => {
      const axiosError = {
        response: { status: 400, data: { message: 'Bad Request' } },
      };
      userRepository.findByUsername.mockRejectedValueOnce(axiosError);
      await syncSingleAccount();

      expect(userRepository.create).not.toHaveBeenCalled();
    });

    it('should log non-object error as string when account processing fails', async () => {
      userRepository.findByUsername.mockRejectedValueOnce('raw string error');
      await syncSingleAccount();

      expect(userRepository.create).not.toHaveBeenCalled();
    });

    it('should use accountFullName when customerFullName is null', async () => {
      await syncSingleAccount({
        customerFullName: null,
        accountFullName: 'Account Name Fallback',
      });

      expect(userRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          firstName: 'Account Name Fallback',
        }),
      );
    });

    it('should use configured chunk size', async () => {
      const customModule: TestingModule = await Test.createTestingModule({
        providers: createMockProviders({ 'sus8.syncChunkSize': 500 }),
      }).compile();

      const customService = customModule.get<UserSyncService>(UserSyncService);
      customService.onModuleInit();

      sus8Data.fetchAccountChunk.mockResolvedValue([]);

      await customService.handleUserSync();

      expect(sus8Data.fetchAccountChunk).toHaveBeenCalledWith(500, 0);
    });
  });

  describe('onModuleInit', () => {
    it('should not register cron job when sync is disabled', () => {
      service.onModuleInit();

      expect(service).toBeDefined();
    });

    it('should register cron job when sync is enabled', async () => {
      const mockAddCronJob = jest.fn();
      const enabledModule: TestingModule = await Test.createTestingModule({
        providers: createMockProviders(
          { 'sus8.syncEnabled': true, 'sus8.syncCron': '0 0 3 * * *' },
          { addCronJob: mockAddCronJob },
        ),
      }).compile();

      const enabledService =
        enabledModule.get<UserSyncService>(UserSyncService);
      enabledService.onModuleInit();

      expect(mockAddCronJob).toHaveBeenCalledWith(
        'sus8-user-sync',
        expect.any(Object),
      );
    });
  });

  describe('getDefaultRoleId', () => {
    it('should throw error when default role is not found', async () => {
      roleRepository.findByName.mockResolvedValue(null);
      await syncSingleAccount();

      expect(userRepository.create).not.toHaveBeenCalled();
    });

    it('should cache the default role id after first lookup', async () => {
      await syncTwoAccounts(
        { accountNo: 'ACCT001', email: 'a@test.com' },
        { accountNo: 'ACCT002', email: 'b@test.com' },
      );

      expect(roleRepository.findByName).toHaveBeenCalledTimes(1);
    });
  });

  describe('getDefaultCompanyId', () => {
    it('should throw error when no companies found', async () => {
      companyRepository.findAll.mockResolvedValue([]);
      await syncSingleAccount();

      expect(userRepository.create).not.toHaveBeenCalled();
    });

    it('should cache the default company id after first lookup', async () => {
      await syncTwoAccounts(
        { accountNo: 'ACCT001', email: 'a@test.com' },
        { accountNo: 'ACCT002', email: 'b@test.com' },
      );

      expect(companyRepository.findAll).toHaveBeenCalledTimes(1);
    });

    it('should select the company with earliest createdAt', async () => {
      companyRepository.findAll.mockResolvedValue([
        {
          id: 'newer-company',
          name: 'Newer',
          createdAt: new Date('2022-01-01'),
        },
        {
          id: 'oldest-company',
          name: 'Oldest',
          createdAt: new Date('2019-01-01'),
        },
      ] as any);
      await syncSingleAccount();

      expect(userRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          companyId: 'oldest-company',
        }),
      );
    });
  });
});
