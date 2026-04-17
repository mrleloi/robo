import { LogoutHandler } from '@core/application/identity/commands/logout/logout.handler';
import { LogoutCommand } from '@core/application/identity/commands/logout/logout.command';
import { createMockSessionRepository } from '@test/helpers';

describe('LogoutHandler', () => {
  let handler: LogoutHandler;
  let sessionRepository: ReturnType<typeof createMockSessionRepository>;

  beforeEach(() => {
    sessionRepository = createMockSessionRepository();

    handler = new LogoutHandler(sessionRepository);
  });

  describe('execute', () => {
    it('should delete session by id', async () => {
      // Arrange
      const command = new LogoutCommand('SESS-00000001');
      sessionRepository.deleteById.mockResolvedValue(undefined);

      // Act
      await handler.execute(command);

      // Assert
      expect(sessionRepository.deleteById).toHaveBeenCalledWith(
        'SESS-00000001',
      );
      expect(sessionRepository.deleteById).toHaveBeenCalledTimes(1);
    });

    it('should not throw when session does not exist', async () => {
      // Arrange - deleteById doesn't throw if session doesn't exist
      const command = new LogoutCommand('NONEXISTENT-SESSION');
      sessionRepository.deleteById.mockResolvedValue(undefined);

      // Act & Assert
      await expect(handler.execute(command)).resolves.not.toThrow();
      expect(sessionRepository.deleteById).toHaveBeenCalledWith(
        'NONEXISTENT-SESSION',
      );
    });

    it('should return void on successful logout', async () => {
      // Arrange
      const command = new LogoutCommand('SESS-00000001');
      sessionRepository.deleteById.mockResolvedValue(undefined);

      // Act
      const result = await handler.execute(command);

      // Assert
      expect(result).toBeUndefined();
    });

    it('should propagate repository errors', async () => {
      // Arrange
      const command = new LogoutCommand('SESS-00000001');
      const error = new Error('Database connection failed');
      sessionRepository.deleteById.mockRejectedValue(error);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(
        'Database connection failed',
      );
    });

    it('should handle different session ID formats', async () => {
      // Arrange
      const command = new LogoutCommand('session-with-different-format');
      sessionRepository.deleteById.mockResolvedValue(undefined);

      // Act
      await handler.execute(command);

      // Assert
      expect(sessionRepository.deleteById).toHaveBeenCalledWith(
        'session-with-different-format',
      );
    });
  });
});
