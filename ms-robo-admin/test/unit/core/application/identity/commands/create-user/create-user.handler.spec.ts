import { CreateUserHandler } from '@core/application/identity/commands/create-user/create-user.handler';
import { CreateUserCommand } from '@core/application/identity/commands/create-user/create-user.command';
import { CompanyRepository } from '@persistence/repositories';
import {
  createMockUserRepository,
  createMockPasswordHasher,
  createMockRoleRepository,
} from '@test/helpers';
import {
  UsernameAlreadyExistsError,
  InvalidRoleError,
  CompanyNotFoundError,
} from '@core/domain/identity/errors/identity.errors';
import { TEST_PASSWORDS } from '@test/fixtures/test-credentials';

describe('CreateUserHandler', () => {
  let handler: CreateUserHandler;
  let userRepository: ReturnType<typeof createMockUserRepository>;
  let passwordHasher: ReturnType<typeof createMockPasswordHasher>;
  let companyRepository: jest.Mocked<CompanyRepository>;
  let roleRepository: ReturnType<typeof createMockRoleRepository>;

  const mockCompany = {
    id: 'COMP-001',
    name: 'Test Company',
    code: 'TEST',
    createdAt: new Date(),
  };

  const mockRole = {
    id: 'ROLE-001',
    name: 'Staff',
    description: 'Staff role',
    createdAt: new Date(),
  };

  const mockUser = {
    id: 'USR-00000001',
    username: 'newuser',
    password: TEST_PASSWORDS.HASHED,
    roleId: 'ROLE-001',
    companyId: 'COMP-001',
    firstName: 'John',
    lastName: 'Doe',
    contactId: null,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(() => {
    userRepository = createMockUserRepository();
    passwordHasher = createMockPasswordHasher();

    companyRepository = {
      findById: jest.fn(),
      findAll: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    } as unknown as jest.Mocked<CompanyRepository>;

    roleRepository = createMockRoleRepository();

    handler = new CreateUserHandler(
      userRepository,
      passwordHasher,
      companyRepository,
      roleRepository as any,
    );
  });

  describe('execute', () => {
    it('should create user successfully', async () => {
      // Arrange
      const command = new CreateUserCommand(
        'newuser',
        TEST_PASSWORDS.PLAIN,
        'ROLE-001',
        'John',
        'Doe',
        'COMP-001',
      );

      companyRepository.findById.mockResolvedValue(mockCompany as any);
      userRepository.findByUsername.mockResolvedValue(null);
      passwordHasher.hash.mockResolvedValue(TEST_PASSWORDS.HASHED);
      roleRepository.findById.mockResolvedValue(mockRole as any);
      userRepository.create.mockResolvedValue(mockUser as any);

      // Act
      const result = await handler.execute(command);

      // Assert
      expect(result).toBeDefined();
      expect(result.user).toEqual(mockUser);
    });

    it('should hash password before creating user', async () => {
      // Arrange
      const command = new CreateUserCommand(
        'newuser',
        TEST_PASSWORDS.PLAIN_ALT,
        'ROLE-001',
        null,
        null,
        'COMP-001',
      );

      companyRepository.findById.mockResolvedValue(mockCompany as any);
      userRepository.findByUsername.mockResolvedValue(null);
      passwordHasher.hash.mockResolvedValue(TEST_PASSWORDS.NEW_HASHED);
      roleRepository.findById.mockResolvedValue(mockRole as any);
      userRepository.create.mockResolvedValue(mockUser as any);

      // Act
      await handler.execute(command);

      // Assert
      expect(passwordHasher.hash).toHaveBeenCalledWith(
        TEST_PASSWORDS.PLAIN_ALT,
      );
      expect(userRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          password: TEST_PASSWORDS.NEW_HASHED,
        }),
      );
    });

    it('should create user without password', async () => {
      // Arrange
      const command = new CreateUserCommand(
        'newuser',
        undefined,
        'ROLE-001',
        null,
        null,
        'COMP-001',
      );

      companyRepository.findById.mockResolvedValue(mockCompany as any);
      userRepository.findByUsername.mockResolvedValue(null);
      roleRepository.findById.mockResolvedValue(mockRole as any);
      userRepository.create.mockResolvedValue({
        ...mockUser,
        password: undefined,
      } as any);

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

    it('should throw UsernameAlreadyExistsError when username exists', async () => {
      // Arrange
      const command = new CreateUserCommand(
        'existinguser',
        TEST_PASSWORDS.PLAIN,
        'ROLE-001',
        null,
        null,
        'COMP-001',
      );

      companyRepository.findById.mockResolvedValue(mockCompany as any);
      userRepository.findByUsername.mockResolvedValue(mockUser as any);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(
        UsernameAlreadyExistsError,
      );
      expect(userRepository.create).not.toHaveBeenCalled();
    });

    it('should throw CompanyNotFoundError when company does not exist', async () => {
      // Arrange
      const command = new CreateUserCommand(
        'newuser',
        TEST_PASSWORDS.PLAIN,
        'ROLE-001',
        null,
        null,
        'COMP-NONEXISTENT',
      );

      companyRepository.findById.mockResolvedValue(null);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(
        CompanyNotFoundError,
      );
      expect(userRepository.create).not.toHaveBeenCalled();
    });

    it('should throw InvalidRoleError when roleId is not provided', async () => {
      // Arrange
      const command = new CreateUserCommand(
        'newuser',
        TEST_PASSWORDS.PLAIN,
        undefined, // no roleId
        null,
        null,
        'COMP-001',
      );

      companyRepository.findById.mockResolvedValue(mockCompany as any);
      userRepository.findByUsername.mockResolvedValue(null);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(InvalidRoleError);
      expect(userRepository.create).not.toHaveBeenCalled();
    });

    it('should throw InvalidRoleError when role does not exist', async () => {
      // Arrange
      const command = new CreateUserCommand(
        'newuser',
        TEST_PASSWORDS.PLAIN,
        'ROLE-NONEXISTENT',
        null,
        null,
        'COMP-001',
      );

      companyRepository.findById.mockResolvedValue(mockCompany as any);
      userRepository.findByUsername.mockResolvedValue(null);
      passwordHasher.hash.mockResolvedValue(TEST_PASSWORDS.NEW_HASHED);
      roleRepository.findById.mockResolvedValue(null);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(InvalidRoleError);
      expect(userRepository.create).not.toHaveBeenCalled();
    });

    it('should pass firstName and lastName to repository', async () => {
      // Arrange
      const command = new CreateUserCommand(
        'newuser',
        TEST_PASSWORDS.PLAIN,
        'ROLE-001',
        'Jane',
        'Smith',
        'COMP-001',
      );

      companyRepository.findById.mockResolvedValue(mockCompany as any);
      userRepository.findByUsername.mockResolvedValue(null);
      passwordHasher.hash.mockResolvedValue(TEST_PASSWORDS.NEW_HASHED);
      roleRepository.findById.mockResolvedValue(mockRole as any);
      userRepository.create.mockResolvedValue(mockUser as any);

      // Act
      await handler.execute(command);

      // Assert
      expect(userRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          firstName: 'Jane',
          lastName: 'Smith',
        }),
      );
    });

    it('should pass contactId to repository when provided', async () => {
      // Arrange
      const command = new CreateUserCommand(
        'newuser',
        TEST_PASSWORDS.PLAIN,
        'ROLE-001',
        null,
        null,
        'COMP-001',
        'CONTACT-001',
      );

      companyRepository.findById.mockResolvedValue(mockCompany as any);
      userRepository.findByUsername.mockResolvedValue(null);
      passwordHasher.hash.mockResolvedValue(TEST_PASSWORDS.NEW_HASHED);
      roleRepository.findById.mockResolvedValue(mockRole as any);
      userRepository.create.mockResolvedValue(mockUser as any);

      // Act
      await handler.execute(command);

      // Assert
      expect(userRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          contactId: 'CONTACT-001',
        }),
      );
    });
  });
});
