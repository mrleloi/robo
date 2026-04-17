import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { RoleRelationalRepository } from '@persistence/repositories/authorization/role.repository';
import {
  RoleEntity,
  RolePermissionEntity,
} from '@persistence/entities/authorization';
import { ID_GENERATOR } from '@shared/constants/injection-tokens';
import { createMockRepository, createMockIdGenerator } from '@test/helpers';

describe('RoleRelationalRepository', () => {
  let repository: RoleRelationalRepository;
  let mockRoleRepo: any;
  let mockPermissionRepo: any;
  let mockIdGenerator: any;

  const mockRole: Partial<RoleEntity> = {
    id: 'ROLE001',
    name: 'Admin',
  };

  const mockPermission: Partial<RolePermissionEntity> = {
    id: 'RP001',
    roleId: 'ROLE001',
    permissionCode: 'users:read',
  };

  beforeEach(async () => {
    mockRoleRepo = createMockRepository<RoleEntity>();
    mockPermissionRepo = createMockRepository<RolePermissionEntity>();
    mockIdGenerator = createMockIdGenerator();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        RoleRelationalRepository,
        { provide: getRepositoryToken(RoleEntity), useValue: mockRoleRepo },
        {
          provide: getRepositoryToken(RolePermissionEntity),
          useValue: mockPermissionRepo,
        },
        { provide: ID_GENERATOR, useValue: mockIdGenerator },
      ],
    }).compile();

    repository = module.get(RoleRelationalRepository);
  });

  describe('findById', () => {
    it('should return role', async () => {
      mockRoleRepo.findOne.mockResolvedValue(mockRole);
      expect(await repository.findById('ROLE001')).toEqual(mockRole);
    });
  });

  describe('findByIdWithPermissions', () => {
    it('should return role with permissions relation', async () => {
      mockRoleRepo.findOne.mockResolvedValue(mockRole);
      await repository.findByIdWithPermissions('ROLE001');
      expect(mockRoleRepo.findOne).toHaveBeenCalledWith({
        where: { id: 'ROLE001' },
        relations: ['permissions'],
      });
    });
  });

  describe('findByName', () => {
    it('should return role by name', async () => {
      mockRoleRepo.findOne.mockResolvedValue(mockRole);
      expect(await repository.findByName('Admin')).toEqual(mockRole);
    });
  });

  describe('findAll', () => {
    it('should return all roles', async () => {
      mockRoleRepo.find.mockResolvedValue([mockRole]);
      expect(await repository.findAll()).toEqual([mockRole]);
    });
  });

  describe('findAllWithPermissions', () => {
    it('should return all roles with permissions', async () => {
      mockRoleRepo.find.mockResolvedValue([mockRole]);
      await repository.findAllWithPermissions();
      expect(mockRoleRepo.find).toHaveBeenCalledWith({
        where: {},
        relations: ['permissions'],
        order: { name: 'ASC' },
      });
    });
  });

  describe('create', () => {
    it('should create with provided id', async () => {
      mockRoleRepo.create.mockReturnValue(mockRole);
      mockRoleRepo.save.mockResolvedValue(mockRole);
      await repository.create({ id: 'ROLE001', name: 'Admin' });
      expect(mockIdGenerator.generate).not.toHaveBeenCalled();
    });

    it('should generate id when not provided', async () => {
      mockIdGenerator.generate.mockResolvedValue('GENERATED001');
      mockRoleRepo.create.mockReturnValue({ ...mockRole, id: 'GENERATED001' });
      mockRoleRepo.save.mockResolvedValue({ ...mockRole, id: 'GENERATED001' });
      const result = await repository.create({ name: 'Admin' });
      expect(mockIdGenerator.generate).toHaveBeenCalled();
      expect(result.id).toBe('GENERATED001');
    });
  });

  describe('update', () => {
    it('should update and return role', async () => {
      const updated = { ...mockRole, name: 'SuperAdmin' };
      mockRoleRepo.update.mockResolvedValue(undefined);
      mockRoleRepo.findOne.mockResolvedValue(updated);
      expect(
        await repository.update('ROLE001', { name: 'SuperAdmin' }),
      ).toEqual(updated);
    });

    it('should throw when not found', async () => {
      mockRoleRepo.update.mockResolvedValue(undefined);
      mockRoleRepo.findOne.mockResolvedValue(null);
      await expect(repository.update('X', {})).rejects.toThrow(
        'Role X not found after update',
      );
    });
  });

  describe('softDelete', () => {
    it('should soft delete', async () => {
      await repository.softDelete('ROLE001');
      expect(mockRoleRepo.softDelete).toHaveBeenCalledWith('ROLE001');
    });
  });

  describe('getPermissionsForRole', () => {
    it('should return permissions for role', async () => {
      mockPermissionRepo.find.mockResolvedValue([mockPermission]);
      const result = await repository.getPermissionsForRole('ROLE001');
      expect(result).toEqual([mockPermission]);
      expect(mockPermissionRepo.find).toHaveBeenCalledWith({
        where: { roleId: 'ROLE001' },
        order: { permissionCode: 'ASC' },
      });
    });
  });

  describe('hasPermission', () => {
    it('should return true when permission exists', async () => {
      mockPermissionRepo.count.mockResolvedValue(1);
      expect(await repository.hasPermission('ROLE001', 'users:read')).toBe(
        true,
      );
    });

    it('should return false when permission does not exist', async () => {
      mockPermissionRepo.count.mockResolvedValue(0);
      expect(await repository.hasPermission('ROLE001', 'users:delete')).toBe(
        false,
      );
    });
  });

  describe('addPermissionToRole', () => {
    it('should add permission with provided id', async () => {
      mockPermissionRepo.create.mockReturnValue(mockPermission);
      mockPermissionRepo.save.mockResolvedValue(mockPermission);
      await repository.addPermissionToRole('ROLE001', {
        id: 'RP001',
        permissionCode: 'users:read',
      });
      expect(mockIdGenerator.generate).not.toHaveBeenCalled();
    });

    it('should generate id when not provided', async () => {
      mockIdGenerator.generate.mockResolvedValue('GEN001');
      mockPermissionRepo.create.mockReturnValue({
        ...mockPermission,
        id: 'GEN001',
      });
      mockPermissionRepo.save.mockResolvedValue({
        ...mockPermission,
        id: 'GEN001',
      });
      await repository.addPermissionToRole('ROLE001', {
        permissionCode: 'users:read',
      });
      expect(mockIdGenerator.generate).toHaveBeenCalled();
    });
  });

  describe('removePermissionFromRole', () => {
    it('should remove permission', async () => {
      await repository.removePermissionFromRole('ROLE001', 'users:read');
      expect(mockPermissionRepo.delete).toHaveBeenCalledWith({
        roleId: 'ROLE001',
        permissionCode: 'users:read',
      });
    });
  });
});
