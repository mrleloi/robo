import { UnprocessableEntityException, HttpStatus } from '@nestjs/common';
import { CommandBus } from '@nestjs/cqrs';
import { LocalStrategy } from '@infrastructure/external/passport/local.strategy';
import { LoginCommand } from '@core/application/identity/commands/login';
import {
  UserNotFoundError,
  IncorrectPasswordError,
} from '@core/domain/identity/errors';

describe('LocalStrategy', () => {
  let strategy: LocalStrategy;
  let commandBus: jest.Mocked<CommandBus>;

  beforeEach(() => {
    commandBus = {
      execute: jest.fn(),
    } as unknown as jest.Mocked<CommandBus>;

    strategy = new LocalStrategy(commandBus);
  });

  describe('validate', () => {
    const mockLoginResult = {
      accessToken: 'access-token-123',
      refreshToken: 'refresh-token-456',
      tokenExpires: 3600,
      user: {
        id: 'user-123',
        username: 'testuser',
        roleId: 'ROLE001',
      },
    };

    it('should return login result on successful authentication', async () => {
      // Arrange
      commandBus.execute.mockResolvedValue(mockLoginResult);

      // Act
      const result = await strategy.validate('testuser', 'password123');

      // Assert
      expect(result).toEqual(mockLoginResult);
      expect(commandBus.execute).toHaveBeenCalledWith(expect.any(LoginCommand));
    });

    it('should throw UnprocessableEntityException when user not found', async () => {
      // Arrange
      commandBus.execute.mockRejectedValue(new UserNotFoundError('testuser'));

      // Act & Assert
      try {
        await strategy.validate('testuser', 'password123');
        fail('Expected exception to be thrown');
      } catch (error) {
        expect(error).toBeInstanceOf(UnprocessableEntityException);
        const exception = error as UnprocessableEntityException;
        const response = exception.getResponse() as {
          status: number;
          errors: Record<string, string>;
        };
        expect(response.status).toBe(HttpStatus.UNPROCESSABLE_ENTITY);
        expect(response.errors).toEqual({ username: 'notFound' });
      }
    });

    it('should throw UnprocessableEntityException when password is incorrect', async () => {
      // Arrange
      commandBus.execute.mockRejectedValue(new IncorrectPasswordError());

      // Act & Assert
      try {
        await strategy.validate('testuser', 'wrongpassword');
        fail('Expected exception to be thrown');
      } catch (error) {
        expect(error).toBeInstanceOf(UnprocessableEntityException);
        const exception = error as UnprocessableEntityException;
        const response = exception.getResponse() as {
          status: number;
          errors: Record<string, string>;
        };
        expect(response.status).toBe(HttpStatus.UNPROCESSABLE_ENTITY);
        expect(response.errors).toEqual({ password: 'incorrectPassword' });
      }
    });

    it('should rethrow unknown errors', async () => {
      // Arrange
      const unknownError = new Error('Database connection failed');
      commandBus.execute.mockRejectedValue(unknownError);

      // Act & Assert
      await expect(
        strategy.validate('testuser', 'password123'),
      ).rejects.toThrow('Database connection failed');
    });

    it('should pass correct command to command bus', async () => {
      // Arrange
      commandBus.execute.mockResolvedValue(mockLoginResult);

      // Act
      await strategy.validate('myuser', 'mypassword');

      // Assert
      const calledCommand = commandBus.execute.mock.calls[0][0] as LoginCommand;
      expect(calledCommand).toBeInstanceOf(LoginCommand);
      expect(calledCommand.username).toBe('myuser');
      expect(calledCommand.password).toBe('mypassword');
    });
  });
});
