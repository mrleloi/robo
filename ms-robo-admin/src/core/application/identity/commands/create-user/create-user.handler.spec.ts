import { CreateUserHandler } from './create-user.handler';
import { CreateUserCommand } from './create-user.command';
import { UserRepositoryPort } from '../../ports/user-repository.port';
import { PasswordHasherPort } from '../../ports/password-hasher.port';
import { CompanyRepository, RoleRepository } from '@persistence/repositories';
import {
  UsernameAlreadyExistsError,
  InvalidRoleError,
  CompanyNotFoundError,
} from '@core/domain/identity/errors/identity.errors';
import { User } from '@core/domain/identity/entities/user.entity';

describe('CreateUserHandler', () => {
  let handler: CreateUserHandler;
  let userRepository: jest.Mocked<UserRepositoryPort>;
  let passwordHasher: jest.Mocked<PasswordHasherPort>;
  let companyRepository: jest.Mocked<CompanyRepository>;
  let roleRepository: jest.Mocked<RoleRepository>;

  const mockCompany = {
    id: 'COMP-00000001',
    name: 'Test Company',
  };

  const mockRole = {
    id: 'ROLE-00000001',
    name: 'User',
  };

  const mockCreatedUser = User.reconstitute({
    id: 'USR-00000001',
    username: 'testuser',
    password: 'hashedPassword123',
    keycloakSubjectId: null,
    roleId: 'ROLE-00000001',
    firstName: 'John',
    lastName: 'Doe',
    companyId: 'COMP-00000001',
    contactId: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  });

  beforeEach(() => {
    userRepository = {
      findById: jest.fn(),
      findByIds: jest.fn(),
      findByUsername: jest.fn(),
      findManyWithPagination: jest.fn(),
      findManyWithPaginationAndRelations: jest.fn(),
      findByIdWithRelations: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      remove: jest.fn(),
    };

    passwordHasher = {
      hash: jest.fn(),
      compare: jest.fn(),
    };

    companyRepository = {
      findById: jest.fn(),
      findByName: jest.fn(),
      findAll: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      softDelete: jest.fn(),
    } as any;

    roleRepository = {
      findById: jest.fn(),
      findByIdWithPermissions: jest.fn(),
      findByName: jest.fn(),
      findAll: jest.fn(),
      findAllWithPermissions: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      softDelete: jest.fn(),
      getPermissionsForRole: jest.fn(),
      addPermissionToRole: jest.fn(),
      removePermissionFromRole: jest.fn(),
    } as any;

    handler = new CreateUserHandler(
      userRepository,
      passwordHasher,
      companyRepository,
      roleRepository,
    );
  });

  describe('execute', () => {
    it('should create user successfully with valid data', async () => {
      // Arrange
      const command = new CreateUserCommand(
        'testuser',
        'password123',
        'ROLE-00000001',
        'John',
        'Doe',
        'COMP-00000001',
        null,
      );

      companyRepository.findById.mockResolvedValue(mockCompany as any);
      userRepository.findByUsername.mockResolvedValue(null);
      passwordHasher.hash.mockResolvedValue('hashedPassword123');
      roleRepository.findById.mockResolvedValue(mockRole as any);
      userRepository.create.mockResolvedValue(mockCreatedUser);

      // Act
      const result = await handler.execute(command);

      // Assert
      expect(result).toBeDefined();
      expect(result.user).toBeDefined();
      expect(result.user.id).toBe('USR-00000001');
      expect(result.user.username).toBe('testuser');
    });

    it('should throw CompanyNotFoundError when company does not exist', async () => {
      // Arrange
      const command = new CreateUserCommand(
        'testuser',
        'password123',
        'ROLE-00000001',
        'John',
        'Doe',
        'COMP-NONEXISTENT',
        null,
      );

      companyRepository.findById.mockResolvedValue(null);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(
        CompanyNotFoundError,
      );
      expect(userRepository.create).not.toHaveBeenCalled();
    });

    it('should throw UsernameAlreadyExistsError when username already exists', async () => {
      // Arrange
      const command = new CreateUserCommand(
        'existinguser',
        'password123',
        'ROLE-00000001',
        'John',
        'Doe',
        'COMP-00000001',
        null,
      );

      companyRepository.findById.mockResolvedValue(mockCompany as any);
      userRepository.findByUsername.mockResolvedValue(mockCreatedUser);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(
        UsernameAlreadyExistsError,
      );
      expect(userRepository.create).not.toHaveBeenCalled();
    });

    it('should throw InvalidRoleError when roleId is not provided', async () => {
      // Arrange
      const command = new CreateUserCommand(
        'testuser',
        'password123',
        undefined, // No roleId
        'John',
        'Doe',
        'COMP-00000001',
        null,
      );

      companyRepository.findById.mockResolvedValue(mockCompany as any);
      userRepository.findByUsername.mockResolvedValue(null);
      passwordHasher.hash.mockResolvedValue('hashedPassword123');

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(InvalidRoleError);
      expect(userRepository.create).not.toHaveBeenCalled();
    });

    it('should throw InvalidRoleError when role does not exist', async () => {
      // Arrange
      const command = new CreateUserCommand(
        'testuser',
        'password123',
        'ROLE-NONEXISTENT',
        'John',
        'Doe',
        'COMP-00000001',
        null,
      );

      companyRepository.findById.mockResolvedValue(mockCompany as any);
      userRepository.findByUsername.mockResolvedValue(null);
      passwordHasher.hash.mockResolvedValue('hashedPassword123');
      roleRepository.findById.mockResolvedValue(null);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(InvalidRoleError);
      expect(userRepository.create).not.toHaveBeenCalled();
    });

    it('should hash password when provided', async () => {
      // Arrange
      const command = new CreateUserCommand(
        'testuser',
        'plainPassword123',
        'ROLE-00000001',
        'John',
        'Doe',
        'COMP-00000001',
        null,
      );

      companyRepository.findById.mockResolvedValue(mockCompany as any);
      userRepository.findByUsername.mockResolvedValue(null);
      passwordHasher.hash.mockResolvedValue('hashedPassword123');
      roleRepository.findById.mockResolvedValue(mockRole as any);
      userRepository.create.mockResolvedValue(mockCreatedUser);

      // Act
      await handler.execute(command);

      // Assert
      expect(passwordHasher.hash).toHaveBeenCalledWith('plainPassword123');
      expect(userRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          password: 'hashedPassword123',
        }),
      );
    });

    it('should not hash password when not provided', async () => {
      // Arrange
      const command = new CreateUserCommand(
        'testuser',
        undefined, // No password
        'ROLE-00000001',
        'John',
        'Doe',
        'COMP-00000001',
        null,
      );

      companyRepository.findById.mockResolvedValue(mockCompany as any);
      userRepository.findByUsername.mockResolvedValue(null);
      roleRepository.findById.mockResolvedValue(mockRole as any);
      userRepository.create.mockResolvedValue(mockCreatedUser);

      // Act
      await handler.execute(command);

      // Assert
      expect(passwordHasher.hash).not.toHaveBeenCalled();
      expect(userRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          password: undefined,
        }),
      );
    });

    it('should pass correct data to userRepository.create', async () => {
      // Arrange
      const command = new CreateUserCommand(
        'newuser',
        'securePass456',
        'ROLE-00000001',
        'Jane',
        'Smith',
        'COMP-00000001',
        'CONT-00000001',
      );

      companyRepository.findById.mockResolvedValue(mockCompany as any);
      userRepository.findByUsername.mockResolvedValue(null);
      passwordHasher.hash.mockResolvedValue('hashedSecurePass456');
      roleRepository.findById.mockResolvedValue(mockRole as any);
      userRepository.create.mockResolvedValue(mockCreatedUser);

      // Act
      await handler.execute(command);

      // Assert
      expect(userRepository.create).toHaveBeenCalledWith({
        username: 'newuser',
        password: 'hashedSecurePass456',
        roleId: 'ROLE-00000001',
        firstName: 'Jane',
        lastName: 'Smith',
        companyId: 'COMP-00000001',
        contactId: 'CONT-00000001',
      });
    });

    it('should handle null firstName and lastName', async () => {
      // Arrange
      const command = new CreateUserCommand(
        'testuser',
        'password123',
        'ROLE-00000001',
        null,
        null,
        'COMP-00000001',
        null,
      );

      companyRepository.findById.mockResolvedValue(mockCompany as any);
      userRepository.findByUsername.mockResolvedValue(null);
      passwordHasher.hash.mockResolvedValue('hashedPassword123');
      roleRepository.findById.mockResolvedValue(mockRole as any);
      userRepository.create.mockResolvedValue(mockCreatedUser);

      // Act
      await handler.execute(command);

      // Assert
      expect(userRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          firstName: null,
          lastName: null,
        }),
      );
    });

    it('should skip company validation when companyId is not provided', async () => {
      // Arrange
      const command = new CreateUserCommand(
        'testuser',
        'password123',
        'ROLE-00000001',
        'John',
        'Doe',
        undefined, // No companyId
        null,
      );

      userRepository.findByUsername.mockResolvedValue(null);
      passwordHasher.hash.mockResolvedValue('hashedPassword123');
      roleRepository.findById.mockResolvedValue(mockRole as any);
      userRepository.create.mockResolvedValue(mockCreatedUser);

      // Act
      await handler.execute(command);

      // Assert
      expect(companyRepository.findById).not.toHaveBeenCalled();
    });

    it('should skip username uniqueness check when username is falsy', async () => {
      // Arrange
      const command = new CreateUserCommand(
        '', // Empty username
        'password123',
        'ROLE-00000001',
        'John',
        'Doe',
        'COMP-00000001',
        null,
      );

      companyRepository.findById.mockResolvedValue(mockCompany as any);
      passwordHasher.hash.mockResolvedValue('hashedPassword123');
      roleRepository.findById.mockResolvedValue(mockRole as any);
      userRepository.create.mockResolvedValue(mockCreatedUser);

      // Act
      await handler.execute(command);

      // Assert
      expect(userRepository.findByUsername).not.toHaveBeenCalled();
    });

    it('should return the created user in the result', async () => {
      // Arrange
      const command = new CreateUserCommand(
        'testuser',
        'password123',
        'ROLE-00000001',
        'John',
        'Doe',
        'COMP-00000001',
        null,
      );

      companyRepository.findById.mockResolvedValue(mockCompany as any);
      userRepository.findByUsername.mockResolvedValue(null);
      passwordHasher.hash.mockResolvedValue('hashedPassword123');
      roleRepository.findById.mockResolvedValue(mockRole as any);
      userRepository.create.mockResolvedValue(mockCreatedUser);

      // Act
      const result = await handler.execute(command);

      // Assert
      expect(result.user).toBe(mockCreatedUser);
      expect(result.user.id).toBe('USR-00000001');
      expect(result.user.username).toBe('testuser');
      expect(result.user.roleId).toBe('ROLE-00000001');
      expect(result.user.firstName).toBe('John');
      expect(result.user.lastName).toBe('Doe');
      expect(result.user.companyId).toBe('COMP-00000001');
    });
  });
});
