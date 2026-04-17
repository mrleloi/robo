import { UpdatePortfolioHandler } from '@core/application/portfolio/commands/update-portfolio/update-portfolio.handler';
import { UpdatePortfolioCommand } from '@core/application/portfolio/commands/update-portfolio/update-portfolio.command';
import { RiskLevel } from '@persistence/entities/enums/holdings.enum';
import {
  PortfolioNotFoundError,
  PortfolioAccessDeniedError,
} from '@core/domain/portfolio/errors';
import { TEST_IP } from '../../utils/test-builder';

describe('UpdatePortfolioHandler', () => {
  let handler: UpdatePortfolioHandler;
  let portfolioRepository: any;

  const mockPortfolio = {
    id: 'portfolio-123',
    name: 'My Portfolio',
    description: 'My investment portfolio',
    riskLevel: RiskLevel.MEDIUM,
    userId: 'user-123',
    updatedAt: new Date(),
  };

  beforeEach(() => {
    portfolioRepository = {
      isOwner: jest.fn(),
      findById: jest.fn(),
      update: jest.fn(),
    };

    handler = new UpdatePortfolioHandler(portfolioRepository);
  });

  describe('execute', () => {
    it('should update portfolio when user is owner', async () => {
      const command = new UpdatePortfolioCommand(
        'portfolio-123',
        'user-123',
        'Updated Portfolio Name',
        'Updated description',
        RiskLevel.HIGH,
        'user-123',
        TEST_IP,
      );

      const updatedPortfolio = {
        ...mockPortfolio,
        name: 'Updated Portfolio Name',
        description: 'Updated description',
        riskLevel: RiskLevel.HIGH,
      };

      portfolioRepository.isOwner.mockResolvedValue(true);
      portfolioRepository.update.mockResolvedValue(updatedPortfolio);

      const result = await handler.execute(command);

      expect(result.name).toBe('Updated Portfolio Name');
      expect(result.description).toBe('Updated description');
      expect(result.riskLevel).toBe(RiskLevel.HIGH);
      expect(portfolioRepository.update).toHaveBeenCalledWith('portfolio-123', {
        name: 'Updated Portfolio Name',
        description: 'Updated description',
        riskLevel: RiskLevel.HIGH,
        updatedBy: 'user-123',
        updatedIp: TEST_IP,
      });
    });

    it('should update portfolio with partial fields', async () => {
      const command = new UpdatePortfolioCommand(
        'portfolio-123',
        'user-123',
        'New Name Only',
      );

      portfolioRepository.isOwner.mockResolvedValue(true);
      portfolioRepository.update.mockResolvedValue({
        ...mockPortfolio,
        name: 'New Name Only',
      });

      const result = await handler.execute(command);

      expect(result.name).toBe('New Name Only');
      expect(portfolioRepository.update).toHaveBeenCalledWith('portfolio-123', {
        name: 'New Name Only',
        description: undefined,
        riskLevel: undefined,
        updatedBy: undefined,
        updatedIp: undefined,
      });
    });

    it('should throw PortfolioNotFoundError when portfolio does not exist', async () => {
      const command = new UpdatePortfolioCommand(
        'portfolio-nonexistent',
        'user-123',
        'New Name',
      );

      portfolioRepository.isOwner.mockResolvedValue(false);
      portfolioRepository.findById.mockResolvedValue(null);

      await expect(handler.execute(command)).rejects.toThrow(
        PortfolioNotFoundError,
      );
      expect(portfolioRepository.update).not.toHaveBeenCalled();
    });

    it('should throw PortfolioAccessDeniedError when user is not owner', async () => {
      const command = new UpdatePortfolioCommand(
        'portfolio-123',
        'other-user',
        'Unauthorized Update',
      );

      portfolioRepository.isOwner.mockResolvedValue(false);
      portfolioRepository.findById.mockResolvedValue(mockPortfolio);

      await expect(handler.execute(command)).rejects.toThrow(
        PortfolioAccessDeniedError,
      );
      expect(portfolioRepository.update).not.toHaveBeenCalled();
    });

    it('should not call findById when user is owner', async () => {
      const command = new UpdatePortfolioCommand(
        'portfolio-123',
        'user-123',
        'Valid Update',
      );

      portfolioRepository.isOwner.mockResolvedValue(true);
      portfolioRepository.update.mockResolvedValue(mockPortfolio);

      await handler.execute(command);

      expect(portfolioRepository.findById).not.toHaveBeenCalled();
    });
  });
});
