import { CreateRoleHandler } from '@core/application/authorization/commands/create-role/create-role.handler';
import { CreateRoleCommand } from '@core/application/authorization/commands/create-role/create-role.command';
import { TestBuilder } from '../../utils/test-builder';
import { RepositoryMockFactory } from '../../utils/repository-mock-factory';
import { IdGeneratorPort } from '@core/application/shared/ports/id-generator.port';
import { RoleNameAlreadyExistsError } from '@core/domain/authorization/errors';

describe('CreateRoleHandler', () => {
  let handler: CreateRoleHandler;
  let roleRepository: any;
  let idGenerator: IdGeneratorPort;
  let mockGenerate: jest.Mock;
  let mockGenerateBatch: jest.Mock;

  beforeEach(() => {
    mockGenerate = jest.fn().mockResolvedValue('');
    mockGenerateBatch = jest.fn().mockResolvedValue([]);

    roleRepository = {
      ...RepositoryMockFactory.createMockRepository(),
      findByName: jest.fn(),
      create: jest.fn(),
      addPermissionToRole: jest.fn(),
    };
    idGenerator = {
      generate: mockGenerate,
      generateBatch: mockGenerateBatch,
    } as unknown as IdGeneratorPort;
    handler = new CreateRoleHandler(roleRepository, idGenerator);
  });

  it('should create a role successfully', async () => {
    const command = new CreateRoleCommand(
      'ADMIN',
      'Administrator',
      'Administrator role',
    );
    const savedRole = TestBuilder.createRole({
      name: 'ADMIN',
      displayName: 'Administrator',
      description: 'Administrator role',
    });
    roleRepository.findByName.mockResolvedValue(null);
    mockGenerate.mockResolvedValue('role-123');
    roleRepository.create.mockResolvedValue(savedRole);

    const result = await handler.execute(command);

    expect(roleRepository.findByName).toHaveBeenCalledWith('ADMIN');
    expect(mockGenerate).toHaveBeenCalledWith('ROLE');
    expect(roleRepository.create).toHaveBeenCalledWith(
      expect.objectContaining({
        id: 'role-123',
        name: 'ADMIN',
        displayName: 'Administrator',
        description: 'Administrator role',
        isSystem: false,
      }),
    );
    expect(result).toBeDefined();
    expect(result.id).toBe(savedRole.id);
    expect(result.name).toBe('ADMIN');
    expect(result.displayName).toBe('Administrator');
    expect(result.description).toBe('Administrator role');
  });

  it('should throw error if role name already exists', async () => {
    const command = new CreateRoleCommand(
      'ADMIN',
      'Administrator',
      'Administrator role',
    );
    const existingRole = TestBuilder.createRole();
    roleRepository.findByName.mockResolvedValue(existingRole);

    await expect(handler.execute(command)).rejects.toThrow(
      RoleNameAlreadyExistsError,
    );
    expect(roleRepository.create).not.toHaveBeenCalled();
  });

  it('should create role with permissions', async () => {
    const command = new CreateRoleCommand(
      'ADMIN',
      'Administrator',
      'Administrator role',
      [{ code: 'user:create', scope: 'global' }],
    );
    const savedRole = TestBuilder.createRole({
      name: 'ADMIN',
      displayName: 'Administrator',
    });
    roleRepository.findByName.mockResolvedValue(null);
    mockGenerate
      .mockResolvedValueOnce('role-123')
      .mockResolvedValueOnce('rperm-1');
    roleRepository.create.mockResolvedValue(savedRole);
    roleRepository.addPermissionToRole.mockResolvedValue({
      id: 'rperm-1',
      permissionCode: 'user:create',
      resource: 'user',
      action: 'create',
      scope: 'global',
    });

    const result = await handler.execute(command);

    expect(roleRepository.addPermissionToRole).toHaveBeenCalledWith(
      'role-123',
      {
        id: 'rperm-1',
        permissionCode: 'user:create',
        resource: 'user',
        action: 'create',
        scope: 'global',
      },
    );
    expect(result.permissions).toHaveLength(1);
    expect(result.permissions?.[0]).toEqual({
      code: 'user:create',
      resource: 'user',
      action: 'create',
      scope: 'global',
    });
  });

  it('should create role without description', async () => {
    const command = new CreateRoleCommand('ADMIN', 'Administrator');
    const savedRole = TestBuilder.createRole({
      name: 'ADMIN',
      displayName: 'Administrator',
      description: null,
    });
    roleRepository.findByName.mockResolvedValue(null);
    mockGenerate.mockResolvedValue('role-123');
    roleRepository.create.mockResolvedValue(savedRole);

    const result = await handler.execute(command);

    expect(result.description).toBeNull();
  });

  it('should create role without permissions', async () => {
    const command = new CreateRoleCommand(
      'ADMIN',
      'Administrator',
      'Administrator role',
    );
    const savedRole = TestBuilder.createRole({
      name: 'ADMIN',
      displayName: 'Administrator',
    });
    roleRepository.findByName.mockResolvedValue(null);
    mockGenerate.mockResolvedValue('role-123');
    roleRepository.create.mockResolvedValue(savedRole);

    const result = await handler.execute(command);

    expect(result.permissions).toEqual([]);
    expect(roleRepository.addPermissionToRole).not.toHaveBeenCalled();
  });
});
