import { LogoutHandler } from '@core/application/identity/commands/logout/logout.handler';
import { LogoutCommand } from '@core/application/identity/commands/logout/logout.command';

describe('LogoutHandler', () => {
  let handler: LogoutHandler;
  let sessionRepository: any;

  beforeEach(() => {
    sessionRepository = {
      deleteById: jest.fn(),
    };

    handler = new LogoutHandler(sessionRepository);
  });

  describe('execute', () => {
    it('should delete session successfully', async () => {
      const command = new LogoutCommand('session-123');

      sessionRepository.deleteById.mockResolvedValue(undefined);

      await handler.execute(command);

      expect(sessionRepository.deleteById).toHaveBeenCalledWith('session-123');
    });

    it('should call deleteById with correct session id', async () => {
      const command = new LogoutCommand('session-456');

      sessionRepository.deleteById.mockResolvedValue(undefined);

      await handler.execute(command);

      expect(sessionRepository.deleteById).toHaveBeenCalledWith('session-456');
    });

    it('should complete without error even if session does not exist', async () => {
      const command = new LogoutCommand('nonexistent-session');

      sessionRepository.deleteById.mockResolvedValue(undefined);

      await expect(handler.execute(command)).resolves.toBeUndefined();
    });
  });
});
