import { LocalStrategy } from '@infrastructure/external/passport/local.strategy';
import { UnprocessableEntityException, HttpStatus } from '@nestjs/common';
import { CommandBus } from '@nestjs/cqrs';
import { LoginCommand } from '@core/application/identity/commands/login';
import {
  UserNotFoundError,
  IncorrectPasswordError,
} from '@core/domain/identity/errors';
import { TEST_PASSWORDS } from '@test/fixtures/test-credentials';

describe('LocalStrategy', () => {
  let strategy: LocalStrategy;
  let mockCommandBus: jest.Mocked<CommandBus>;

  const mockLoginResult = {
    token: 'access-token',
    refreshToken: 'refresh-token',
    tokenExpires: 3600,
    user: {
      id: 'user-123',
      username: 'johndoe',
    },
  };

  beforeEach(() => {
    mockCommandBus = {
      execute: jest.fn(),
    } as any;

    strategy = new LocalStrategy(mockCommandBus);
  });

  describe('validate', () => {
    it('should return login result on successful authentication', async () => {
      mockCommandBus.execute.mockResolvedValue(mockLoginResult);

      const result = await strategy.validate('johndoe', TEST_PASSWORDS.PLAIN);

      expect(result).toEqual(mockLoginResult);
      expect(mockCommandBus.execute).toHaveBeenCalledWith(
        expect.any(LoginCommand),
      );
    });

    it('should pass username and password to LoginCommand', async () => {
      mockCommandBus.execute.mockResolvedValue(mockLoginResult);

      await strategy.validate('testuser', TEST_PASSWORDS.TEST);

      const command = mockCommandBus.execute.mock.calls[0][0] as LoginCommand;
      expect(command.username).toBe('testuser');
      expect(command.password).toBe(TEST_PASSWORDS.TEST);
    });

    it('should throw UnprocessableEntityException for UserNotFoundError', async () => {
      mockCommandBus.execute.mockRejectedValue(new UserNotFoundError());

      await expect(
        strategy.validate('nonexistent', 'password'),
      ).rejects.toThrow(UnprocessableEntityException);

      try {
        await strategy.validate('nonexistent', 'password');
      } catch (error) {
        expect(error).toBeInstanceOf(UnprocessableEntityException);
        const response = (error as UnprocessableEntityException).getResponse();
        expect(response).toMatchObject({
          status: HttpStatus.UNPROCESSABLE_ENTITY,
          errors: { username: 'notFound' },
        });
      }
    });

    it('should throw UnprocessableEntityException for IncorrectPasswordError', async () => {
      mockCommandBus.execute.mockRejectedValue(new IncorrectPasswordError());

      await expect(
        strategy.validate('johndoe', 'wrongpassword'),
      ).rejects.toThrow(UnprocessableEntityException);

      try {
        await strategy.validate('johndoe', 'wrongpassword');
      } catch (error) {
        expect(error).toBeInstanceOf(UnprocessableEntityException);
        const response = (error as UnprocessableEntityException).getResponse();
        expect(response).toMatchObject({
          status: HttpStatus.UNPROCESSABLE_ENTITY,
          errors: { password: 'incorrectPassword' },
        });
      }
    });

    it('should rethrow other errors', async () => {
      const genericError = new Error('Database connection failed');
      mockCommandBus.execute.mockRejectedValue(genericError);

      await expect(strategy.validate('johndoe', 'password')).rejects.toThrow(
        'Database connection failed',
      );
    });
  });
});
