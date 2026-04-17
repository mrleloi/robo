import { CreateUserHandler } from '@core/application/identity/commands/create-user/create-user.handler';
import { CreateUserCommand } from '@core/application/identity/commands/create-user/create-user.command';
import { TestBuilder } from '../../utils/test-builder';
import { RepositoryMockFactory } from '../../utils/repository-mock-factory';
import {
  UsernameAlreadyExistsError,
  InvalidRoleError,
  CompanyNotFoundError,
} from '@core/domain/identity/errors/identity.errors';

describe('CreateUserHandler', () => {
  let handler: CreateUserHandler;
  let userRepository: any;
  let passwordHasher: any;
  let companyRepository: any;
  let roleRepository: any;

  beforeEach(() => {
    userRepository = {
      ...RepositoryMockFactory.createMockRepository(),
      findByUsername: jest.fn(),
      create: jest.fn(),
    };
    passwordHasher = {
      hash: jest.fn(),
      compare: jest.fn(),
    };
    companyRepository = {
      ...RepositoryMockFactory.createMockRepository(),
      findById: jest.fn(),
    };
    roleRepository = {
      ...RepositoryMockFactory.createMockRepository(),
      findById: jest.fn(),
    };
    handler = new CreateUserHandler(
      userRepository,
      passwordHasher,
      companyRepository,
      roleRepository,
    );
  });

  describe('execute', () => {
    it('should create user successfully with all required fields', async () => {
      const mockRole = TestBuilder.createRole({
        id: 'role-123',
        name: 'ADMIN',
        userType: 'admin',
      });
      const mockCompany = { id: 'company-123', name: 'Test Company' };
      const mockUser = TestBuilder.createUser({
        id: 'user-123',
        username: 'newuser',
        firstName: 'John',
        lastName: 'Doe',
        roleId: 'role-123',
        companyId: 'company-123',
      });

      companyRepository.findById.mockResolvedValue(mockCompany);
      userRepository.findByUsername.mockResolvedValue(null);
      passwordHasher.hash.mockResolvedValue('hashed-password');
      roleRepository.findById.mockResolvedValue(mockRole);
      userRepository.create.mockResolvedValue(mockUser);

      const command = new CreateUserCommand(
        'newuser',
        'password123',
        'role-123',
        'John',
        'Doe',
        'company-123',
        null,
      );
      const result = await handler.execute(command);

      expect(companyRepository.findById).toHaveBeenCalledWith('company-123');
      expect(userRepository.findByUsername).toHaveBeenCalledWith('newuser');
      expect(passwordHasher.hash).toHaveBeenCalledWith('password123');
      expect(roleRepository.findById).toHaveBeenCalledWith('role-123');
      expect(result.user).toBeDefined();
      expect(result.user.username).toBe('newuser');
    });

    it('should throw CompanyNotFoundError when company does not exist', async () => {
      companyRepository.findById.mockResolvedValue(null);

      const command = new CreateUserCommand(
        'newuser',
        'password123',
        'role-123',
        'John',
        'Doe',
        'non-existent-company',
      );

      await expect(handler.execute(command)).rejects.toThrow(
        CompanyNotFoundError,
      );
      expect(userRepository.create).not.toHaveBeenCalled();
    });

    it('should throw UsernameAlreadyExistsError when username is taken', async () => {
      const mockCompany = { id: 'company-123', name: 'Test Company' };
      const existingUser = TestBuilder.createUser({
        id: 'existing-user',
        username: 'newuser',
      });

      companyRepository.findById.mockResolvedValue(mockCompany);
      userRepository.findByUsername.mockResolvedValue(existingUser);

      const command = new CreateUserCommand(
        'newuser',
        'password123',
        'role-123',
        'John',
        'Doe',
        'company-123',
      );

      await expect(handler.execute(command)).rejects.toThrow(
        UsernameAlreadyExistsError,
      );
      expect(userRepository.create).not.toHaveBeenCalled();
    });

    it('should throw InvalidRoleError when roleId is not provided', async () => {
      const mockCompany = { id: 'company-123', name: 'Test Company' };

      companyRepository.findById.mockResolvedValue(mockCompany);
      userRepository.findByUsername.mockResolvedValue(null);

      const command = new CreateUserCommand(
        'newuser',
        'password123',
        undefined, // no roleId
        'John',
        'Doe',
        'company-123',
      );

      await expect(handler.execute(command)).rejects.toThrow(InvalidRoleError);
      expect(userRepository.create).not.toHaveBeenCalled();
    });

    it('should throw InvalidRoleError when role does not exist', async () => {
      const mockCompany = { id: 'company-123', name: 'Test Company' };

      companyRepository.findById.mockResolvedValue(mockCompany);
      userRepository.findByUsername.mockResolvedValue(null);
      passwordHasher.hash.mockResolvedValue('hashed-password');
      roleRepository.findById.mockResolvedValue(null);

      const command = new CreateUserCommand(
        'newuser',
        'password123',
        'non-existent-role',
        'John',
        'Doe',
        'company-123',
      );

      await expect(handler.execute(command)).rejects.toThrow(InvalidRoleError);
      expect(userRepository.create).not.toHaveBeenCalled();
    });

    it('should create user without password', async () => {
      const mockRole = TestBuilder.createRole({
        id: 'role-123',
        name: 'ADMIN',
      });
      const mockCompany = { id: 'company-123', name: 'Test Company' };
      const mockUser = TestBuilder.createUser({
        id: 'user-123',
        username: 'newuser',
        password: undefined,
      });

      companyRepository.findById.mockResolvedValue(mockCompany);
      userRepository.findByUsername.mockResolvedValue(null);
      roleRepository.findById.mockResolvedValue(mockRole);
      userRepository.create.mockResolvedValue(mockUser);

      const command = new CreateUserCommand(
        'newuser',
        undefined, // no password
        'role-123',
        'John',
        'Doe',
        'company-123',
      );
      const result = await handler.execute(command);

      expect(passwordHasher.hash).not.toHaveBeenCalled();
      expect(result.user).toBeDefined();
    });

    it('should skip company validation when companyId is not provided', async () => {
      const mockRole = TestBuilder.createRole({
        id: 'role-123',
        name: 'ADMIN',
      });
      const mockUser = TestBuilder.createUser({
        id: 'user-123',
        username: 'newuser',
      });

      userRepository.findByUsername.mockResolvedValue(null);
      passwordHasher.hash.mockResolvedValue('hashed-password');
      roleRepository.findById.mockResolvedValue(mockRole);
      userRepository.create.mockResolvedValue(mockUser);

      const command = new CreateUserCommand(
        'newuser',
        'password123',
        'role-123',
        'John',
        'Doe',
        undefined, // no companyId
      );
      const result = await handler.execute(command);

      expect(companyRepository.findById).not.toHaveBeenCalled();
      expect(result.user).toBeDefined();
    });
  });
});
