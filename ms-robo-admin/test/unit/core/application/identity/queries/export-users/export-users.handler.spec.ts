import { ExportUsersHandler } from '@core/application/identity/queries/export-users/export-users.handler';
import { ExportUsersQuery } from '@core/application/identity/queries/export-users/export-users.query';
import { createMockUserRepository } from '@test/helpers';

describe('ExportUsersHandler', () => {
  let handler: ExportUsersHandler;
  let userRepository: ReturnType<typeof createMockUserRepository>;

  const mockUsers = [
    {
      id: 'USER-001',
      username: 'alice',
      roleId: 'ROLE-ADMIN',
      firstName: 'Alice',
      lastName: 'Smith',
      companyId: 'COMP-001',
      contactId: 'CON-001',
      createdAt: new Date('2024-01-15T10:00:00Z'),
      updatedAt: new Date('2024-02-01T12:00:00Z'),
    },
    {
      id: 'USER-002',
      username: 'bob',
      roleId: 'ROLE-USER',
      firstName: 'Bob',
      lastName: 'Jones',
      companyId: 'COMP-002',
      contactId: null,
      createdAt: new Date('2024-01-20T08:00:00Z'),
      updatedAt: null,
    },
  ];

  beforeEach(() => {
    userRepository = createMockUserRepository();

    handler = new ExportUsersHandler(userRepository);
  });

  describe('JSON format', () => {
    it('should export users as JSON', async () => {
      userRepository.findManyWithPagination.mockResolvedValue(mockUsers as any);
      const query = new ExportUsersQuery('json');

      const result = await handler.execute(query);

      expect(result.contentType).toBe('application/json');
      expect(result.filename).toMatch(/^users-.*\.json$/);

      const parsed = JSON.parse(result.data);
      expect(parsed).toHaveLength(2);
      expect(parsed[0].id).toBe('USER-001');
      expect(parsed[0].username).toBe('alice');
    });

    it('should include all expected fields in JSON', async () => {
      userRepository.findManyWithPagination.mockResolvedValue(mockUsers as any);
      const query = new ExportUsersQuery('json');

      const result = await handler.execute(query);
      const parsed = JSON.parse(result.data);

      expect(Object.keys(parsed[0])).toEqual(
        expect.arrayContaining([
          'id',
          'username',
          'roleId',
          'firstName',
          'lastName',
          'companyId',
          'contactId',
          'createdAt',
          'updatedAt',
        ]),
      );
    });
  });

  describe('CSV format', () => {
    it('should export users as CSV', async () => {
      userRepository.findManyWithPagination.mockResolvedValue(mockUsers as any);
      const query = new ExportUsersQuery('csv');

      const result = await handler.execute(query);

      expect(result.contentType).toBe('text/csv');
      expect(result.filename).toMatch(/^users-.*\.csv$/);

      const lines = result.data.split('\n');
      expect(lines[0]).toBe(
        'id,username,roleId,firstName,lastName,companyId,contactId,createdAt,updatedAt',
      );
      expect(lines.length).toBe(3); // header + 2 rows
    });

    it('should handle empty result', async () => {
      userRepository.findManyWithPagination.mockResolvedValue([]);
      const query = new ExportUsersQuery('csv');

      const result = await handler.execute(query);

      const lines = result.data.split('\n');
      expect(lines.length).toBe(1); // header only
    });
  });

  describe('query options', () => {
    it('should pass filter options to repository', async () => {
      userRepository.findManyWithPagination.mockResolvedValue([]);
      const query = new ExportUsersQuery('json', { role: 'admin' });

      await handler.execute(query);

      expect(userRepository.findManyWithPagination).toHaveBeenCalledWith(
        expect.objectContaining({
          filterOptions: { role: 'admin' },
          paginationOptions: { page: 1, limit: 10000 },
        }),
      );
    });

    it('should request up to 10000 records', async () => {
      userRepository.findManyWithPagination.mockResolvedValue([]);
      const query = new ExportUsersQuery('json');

      await handler.execute(query);

      expect(userRepository.findManyWithPagination).toHaveBeenCalledWith(
        expect.objectContaining({
          paginationOptions: { page: 1, limit: 10000 },
        }),
      );
    });
  });
});
