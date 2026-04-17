import { DeletePortfolioHandler } from '@core/application/portfolio/commands/delete-portfolio/delete-portfolio.handler';
import { DeletePortfolioCommand } from '@core/application/portfolio/commands/delete-portfolio/delete-portfolio.command';
import {
  PortfolioNotFoundError,
  PortfolioAccessDeniedError,
} from '@core/domain/portfolio/errors';

describe('DeletePortfolioHandler', () => {
  let handler: DeletePortfolioHandler;
  let portfolioRepository: any;

  const mockPortfolio = {
    id: 'portfolio-123',
    name: 'My Portfolio',
    userId: 'user-123',
  };

  beforeEach(() => {
    portfolioRepository = {
      isOwner: jest.fn(),
      findById: jest.fn(),
      softDelete: jest.fn(),
    };

    handler = new DeletePortfolioHandler(portfolioRepository);
  });

  describe('execute', () => {
    it('should delete portfolio when user is owner', async () => {
      const command = new DeletePortfolioCommand('portfolio-123', 'user-123');

      portfolioRepository.isOwner.mockResolvedValue(true);
      portfolioRepository.softDelete.mockResolvedValue(undefined);

      await handler.execute(command);

      expect(portfolioRepository.isOwner).toHaveBeenCalledWith(
        'portfolio-123',
        'user-123',
      );
      expect(portfolioRepository.softDelete).toHaveBeenCalledWith(
        'portfolio-123',
      );
    });

    it('should throw PortfolioNotFoundError when portfolio does not exist', async () => {
      const command = new DeletePortfolioCommand(
        'portfolio-nonexistent',
        'user-123',
      );

      portfolioRepository.isOwner.mockResolvedValue(false);
      portfolioRepository.findById.mockResolvedValue(null);

      await expect(handler.execute(command)).rejects.toThrow(
        PortfolioNotFoundError,
      );
      expect(portfolioRepository.softDelete).not.toHaveBeenCalled();
    });

    it('should throw PortfolioAccessDeniedError when user is not owner', async () => {
      const command = new DeletePortfolioCommand('portfolio-123', 'other-user');

      portfolioRepository.isOwner.mockResolvedValue(false);
      portfolioRepository.findById.mockResolvedValue(mockPortfolio);

      await expect(handler.execute(command)).rejects.toThrow(
        PortfolioAccessDeniedError,
      );
      expect(portfolioRepository.softDelete).not.toHaveBeenCalled();
    });

    it('should not call findById when user is owner', async () => {
      const command = new DeletePortfolioCommand('portfolio-123', 'user-123');

      portfolioRepository.isOwner.mockResolvedValue(true);
      portfolioRepository.softDelete.mockResolvedValue(undefined);

      await handler.execute(command);

      expect(portfolioRepository.findById).not.toHaveBeenCalled();
    });
  });
});
