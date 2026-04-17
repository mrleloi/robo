import { LogoutHandler } from './logout.handler';
import { LogoutCommand } from './logout.command';
import { SessionRepositoryPort } from '../../ports/session-repository.port';

describe('LogoutHandler', () => {
  let handler: LogoutHandler;
  let sessionRepository: jest.Mocked<SessionRepositoryPort>;

  beforeEach(() => {
    sessionRepository = {
      findById: jest.fn(),
      findByHash: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      deleteById: jest.fn(),
      deleteByUserId: jest.fn(),
      deleteByUserIdWithExclude: jest.fn(),
    };

    handler = new LogoutHandler(sessionRepository);
  });

  describe('execute', () => {
    it('should delete session successfully with valid session id', async () => {
      // Arrange
      const sessionId = 'session-123';
      const command = new LogoutCommand(sessionId);

      sessionRepository.deleteById.mockResolvedValue(undefined);

      // Act
      const result = await handler.execute(command);

      // Assert
      expect(result).toBeUndefined();
      expect(sessionRepository.deleteById).toHaveBeenCalledWith(sessionId);
      expect(sessionRepository.deleteById).toHaveBeenCalledTimes(1);
    });

    it('should call sessionRepository.deleteById with correct session id', async () => {
      // Arrange
      const sessionId = 'unique-session-id-456';
      const command = new LogoutCommand(sessionId);

      sessionRepository.deleteById.mockResolvedValue(undefined);

      // Act
      await handler.execute(command);

      // Assert
      expect(sessionRepository.deleteById).toHaveBeenCalledWith(sessionId);
    });

    it('should propagate error when sessionRepository.deleteById fails', async () => {
      // Arrange
      const sessionId = 'session-789';
      const command = new LogoutCommand(sessionId);
      const error = new Error('Database connection failed');

      sessionRepository.deleteById.mockRejectedValue(error);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(
        'Database connection failed',
      );
    });

    it('should handle empty session id', async () => {
      // Arrange
      const sessionId = '';
      const command = new LogoutCommand(sessionId);

      sessionRepository.deleteById.mockResolvedValue(undefined);

      // Act
      const result = await handler.execute(command);

      // Assert
      expect(result).toBeUndefined();
      expect(sessionRepository.deleteById).toHaveBeenCalledWith('');
    });

    it('should not call any other repository methods', async () => {
      // Arrange
      const sessionId = 'session-test';
      const command = new LogoutCommand(sessionId);

      sessionRepository.deleteById.mockResolvedValue(undefined);

      // Act
      await handler.execute(command);

      // Assert
      expect(sessionRepository.deleteById).toHaveBeenCalled();
      expect(sessionRepository.findById).not.toHaveBeenCalled();
      expect(sessionRepository.findByHash).not.toHaveBeenCalled();
      expect(sessionRepository.create).not.toHaveBeenCalled();
      expect(sessionRepository.update).not.toHaveBeenCalled();
      expect(sessionRepository.deleteByUserId).not.toHaveBeenCalled();
      expect(
        sessionRepository.deleteByUserIdWithExclude,
      ).not.toHaveBeenCalled();
    });
  });
});
