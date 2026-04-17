import { BulkImportUsersHandler } from '@core/application/identity/commands/bulk-import-users/bulk-import-users.handler';
import {
  BulkImportUsersCommand,
  UserImportRow,
} from '@core/application/identity/commands/bulk-import-users/bulk-import-users.command';
import {
  createMockUserRepository,
  createMockPasswordHasher,
} from '@test/helpers';
import { TEST_PASSWORDS } from '@test/fixtures/test-credentials';

describe('BulkImportUsersHandler', () => {
  let handler: BulkImportUsersHandler;
  let userRepository: ReturnType<typeof createMockUserRepository>;
  let passwordHasher: ReturnType<typeof createMockPasswordHasher>;

  beforeEach(() => {
    userRepository = createMockUserRepository();
    passwordHasher = createMockPasswordHasher();

    handler = new BulkImportUsersHandler(userRepository, passwordHasher);
  });

  const validRow: UserImportRow = {
    username: 'testuser',
    password: TEST_PASSWORDS.PLAIN,
    roleId: 'ROLE-001',
    firstName: 'John',
    lastName: 'Doe',
    companyId: 'COMP-001',
  };

  describe('validation', () => {
    it('should fail when username is missing', async () => {
      const command = new BulkImportUsersCommand([
        { ...validRow, username: '' },
      ]);

      const result = await handler.execute(command);

      expect(result.failed).toBe(1);
      expect(result.created).toBe(0);
      expect(result.errors).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ field: 'username' }),
        ]),
      );
    });

    it('should fail when username is less than 3 characters', async () => {
      const command = new BulkImportUsersCommand([
        { ...validRow, username: 'ab' },
      ]);

      const result = await handler.execute(command);

      expect(result.failed).toBe(1);
      expect(result.errors).toEqual(
        expect.arrayContaining([
          expect.objectContaining({
            field: 'username',
            message: expect.stringContaining('at least 3 characters'),
          }),
        ]),
      );
    });

    it('should fail when companyId is missing', async () => {
      const command = new BulkImportUsersCommand([
        { ...validRow, companyId: '' },
      ]);

      const result = await handler.execute(command);

      expect(result.failed).toBe(1);
      expect(result.errors).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ field: 'companyId' }),
        ]),
      );
    });

    it('should report correct row numbers for errors', async () => {
      const command = new BulkImportUsersCommand([
        validRow,
        { ...validRow, username: '' },
        validRow,
      ]);

      userRepository.create.mockResolvedValue({} as any);
      passwordHasher.hash.mockResolvedValue('hashed');

      const result = await handler.execute(command);

      expect(result.errors[0].row).toBe(2);
    });
  });

  describe('create mode', () => {
    it('should create a new user successfully', async () => {
      const command = new BulkImportUsersCommand([validRow], 'create');

      passwordHasher.hash.mockResolvedValue(TEST_PASSWORDS.HASHED);
      userRepository.create.mockResolvedValue({} as any);

      const result = await handler.execute(command);

      expect(result.total).toBe(1);
      expect(result.created).toBe(1);
      expect(result.failed).toBe(0);
      expect(passwordHasher.hash).toHaveBeenCalledWith(TEST_PASSWORDS.PLAIN);
      expect(userRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          username: 'testuser',
          password: TEST_PASSWORDS.HASHED,
          companyId: 'COMP-001',
        }),
      );
    });

    it('should create user without password when not provided', async () => {
      const rowWithoutPassword = { ...validRow, password: undefined };
      const command = new BulkImportUsersCommand(
        [rowWithoutPassword],
        'create',
      );

      userRepository.create.mockResolvedValue({} as any);

      const result = await handler.execute(command);

      expect(result.created).toBe(1);
      expect(passwordHasher.hash).not.toHaveBeenCalled();
      expect(userRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({ password: undefined }),
      );
    });

    it('should handle repository error and aggregate failures', async () => {
      const command = new BulkImportUsersCommand([validRow, validRow]);

      passwordHasher.hash.mockResolvedValue('hashed');
      userRepository.create
        .mockRejectedValueOnce(new Error('Duplicate username'))
        .mockResolvedValueOnce({} as any);

      const result = await handler.execute(command);

      expect(result.created).toBe(1);
      expect(result.failed).toBe(1);
      expect(result.errors[0].message).toBe('Duplicate username');
    });
  });

  describe('upsert mode', () => {
    it('should update existing user in upsert mode', async () => {
      const command = new BulkImportUsersCommand([validRow], 'upsert');

      const existingUser = { id: 'USER-001', username: 'testuser' };
      userRepository.findByUsername.mockResolvedValue(existingUser as any);
      userRepository.update.mockResolvedValue({} as any);

      const result = await handler.execute(command);

      expect(result.updated).toBe(1);
      expect(result.created).toBe(0);
      expect(userRepository.update).toHaveBeenCalledWith('USER-001', {
        firstName: 'John',
        lastName: 'Doe',
        roleId: 'ROLE-001',
      });
    });

    it('should create new user in upsert mode when not found', async () => {
      const command = new BulkImportUsersCommand([validRow], 'upsert');

      userRepository.findByUsername.mockResolvedValue(null);
      passwordHasher.hash.mockResolvedValue('hashed');
      userRepository.create.mockResolvedValue({} as any);

      const result = await handler.execute(command);

      expect(result.created).toBe(1);
      expect(result.updated).toBe(0);
    });

    it('should not lookup existing user in create mode', async () => {
      const command = new BulkImportUsersCommand([validRow], 'create');

      passwordHasher.hash.mockResolvedValue('hashed');
      userRepository.create.mockResolvedValue({} as any);

      await handler.execute(command);

      expect(userRepository.findByUsername).not.toHaveBeenCalled();
    });
  });

  describe('mixed results', () => {
    it('should handle a mix of valid and invalid rows', async () => {
      const rows: UserImportRow[] = [
        validRow,
        { ...validRow, username: '' },
        { ...validRow, username: 'user2', companyId: '' },
        { ...validRow, username: 'user3' },
      ];
      const command = new BulkImportUsersCommand(rows, 'create');

      passwordHasher.hash.mockResolvedValue('hashed');
      userRepository.create.mockResolvedValue({} as any);

      const result = await handler.execute(command);

      expect(result.total).toBe(4);
      expect(result.created).toBe(2);
      expect(result.failed).toBe(2);
      expect(result.errors.length).toBeGreaterThanOrEqual(2);
    });
  });
});
