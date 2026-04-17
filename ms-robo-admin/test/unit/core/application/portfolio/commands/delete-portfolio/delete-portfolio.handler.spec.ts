import { DeletePortfolioHandler } from '@core/application/portfolio/commands/delete-portfolio/delete-portfolio.handler';
import { DeletePortfolioCommand } from '@core/application/portfolio/commands/delete-portfolio/delete-portfolio.command';
import {
  PortfolioNotFoundError,
  PortfolioAccessDeniedError,
} from '@core/domain/portfolio/errors';
import { PortfolioPort } from '@core/application/portfolio-request/ports';
import { createMockPortfolioRepository } from '@test/helpers';

describe('DeletePortfolioHandler', () => {
  let handler: DeletePortfolioHandler;
  let repository: jest.Mocked<PortfolioPort>;

  const mockPortfolio = {
    id: 'PTF-00000001',
    name: 'My Portfolio',
    userId: 'USR-00000001',
    riskLevel: 'MEDIUM',
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(() => {
    repository = createMockPortfolioRepository();

    handler = new DeletePortfolioHandler(repository);
  });

  describe('execute', () => {
    it('should delete portfolio successfully', async () => {
      // Arrange
      const command = new DeletePortfolioCommand(
        'PTF-00000001',
        'USR-00000001',
      );

      repository.isOwner.mockResolvedValue(true);
      repository.softDelete.mockResolvedValue(undefined);

      // Act
      await handler.execute(command);

      // Assert
      expect(repository.softDelete).toHaveBeenCalledWith('PTF-00000001');
    });

    it('should throw PortfolioNotFoundError when portfolio does not exist', async () => {
      // Arrange
      const command = new DeletePortfolioCommand(
        'PTF-99999999',
        'USR-00000001',
      );

      repository.isOwner.mockResolvedValue(false);
      repository.findById.mockResolvedValue(null);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(
        PortfolioNotFoundError,
      );
      expect(repository.softDelete).not.toHaveBeenCalled();
    });

    it('should throw PortfolioAccessDeniedError when user does not own portfolio', async () => {
      // Arrange
      const command = new DeletePortfolioCommand(
        'PTF-00000001',
        'USR-00000002', // Different user
      );

      repository.isOwner.mockResolvedValue(false);
      repository.findById.mockResolvedValue(mockPortfolio as any);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(
        PortfolioAccessDeniedError,
      );
      expect(repository.softDelete).not.toHaveBeenCalled();
    });

    it('should check ownership before deletion', async () => {
      // Arrange
      const command = new DeletePortfolioCommand(
        'PTF-00000001',
        'USR-00000001',
      );

      repository.isOwner.mockResolvedValue(true);
      repository.softDelete.mockResolvedValue(undefined);

      // Act
      await handler.execute(command);

      // Assert
      expect(repository.isOwner).toHaveBeenCalledWith(
        'PTF-00000001',
        'USR-00000001',
      );
    });

    it('should perform soft delete not hard delete', async () => {
      // Arrange
      const command = new DeletePortfolioCommand(
        'PTF-00000001',
        'USR-00000001',
      );

      repository.isOwner.mockResolvedValue(true);
      repository.softDelete.mockResolvedValue(undefined);

      // Act
      await handler.execute(command);

      // Assert
      expect(repository.softDelete).toHaveBeenCalledWith('PTF-00000001');
      expect(repository.softDelete).toHaveBeenCalledTimes(1);
    });
  });
});
