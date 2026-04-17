import { UpdatePortfolioHandler } from '@core/application/portfolio/commands/update-portfolio/update-portfolio.handler';
import { UpdatePortfolioCommand } from '@core/application/portfolio/commands/update-portfolio/update-portfolio.command';
import { RiskLevel } from '@persistence/entities/enums';
import {
  PortfolioNotFoundError,
  PortfolioAccessDeniedError,
} from '@core/domain/portfolio/errors';
import { PortfolioPort } from '@core/application/portfolio-request/ports';
import { createMockPortfolioRepository } from '@test/helpers';
import { TEST_IPS } from '@test/fixtures/test-credentials';

describe('UpdatePortfolioHandler', () => {
  let handler: UpdatePortfolioHandler;
  let repository: jest.Mocked<PortfolioPort>;

  const mockPortfolio = {
    id: 'PTF-00000001',
    name: 'My Portfolio',
    description: 'Original description',
    userId: 'USR-00000001',
    riskLevel: RiskLevel.MEDIUM,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(() => {
    repository = createMockPortfolioRepository();

    handler = new UpdatePortfolioHandler(repository);
  });

  describe('execute', () => {
    it('should update portfolio successfully', async () => {
      // Arrange
      const command = new UpdatePortfolioCommand(
        'PTF-00000001',
        'USR-00000001',
        'Updated Portfolio',
        'New description',
        RiskLevel.HIGH,
        'admin',
        '192.168.1.1',
      );

      const updatedPortfolio = {
        ...mockPortfolio,
        name: 'Updated Portfolio',
        description: 'New description',
        riskLevel: RiskLevel.HIGH,
      };

      repository.isOwner.mockResolvedValue(true);
      repository.update.mockResolvedValue(updatedPortfolio as any);

      // Act
      const result = await handler.execute(command);

      // Assert
      expect(result.name).toBe('Updated Portfolio');
      expect(result.description).toBe('New description');
      expect(result.riskLevel).toBe(RiskLevel.HIGH);
    });

    it('should throw PortfolioNotFoundError when portfolio does not exist', async () => {
      // Arrange
      const command = new UpdatePortfolioCommand(
        'PTF-99999999',
        'USR-00000001',
        'New Name',
      );

      repository.isOwner.mockResolvedValue(false);
      repository.findById.mockResolvedValue(null);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(
        PortfolioNotFoundError,
      );
      expect(repository.update).not.toHaveBeenCalled();
    });

    it('should throw PortfolioAccessDeniedError when user does not own portfolio', async () => {
      // Arrange
      const command = new UpdatePortfolioCommand(
        'PTF-00000001',
        'USR-00000002', // Different user
        'New Name',
      );

      repository.isOwner.mockResolvedValue(false);
      repository.findById.mockResolvedValue(mockPortfolio as any);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(
        PortfolioAccessDeniedError,
      );
      expect(repository.update).not.toHaveBeenCalled();
    });

    it('should check ownership before update', async () => {
      // Arrange
      const command = new UpdatePortfolioCommand(
        'PTF-00000001',
        'USR-00000001',
        'New Name',
      );

      repository.isOwner.mockResolvedValue(true);
      repository.update.mockResolvedValue(mockPortfolio as any);

      // Act
      await handler.execute(command);

      // Assert
      expect(repository.isOwner).toHaveBeenCalledWith(
        'PTF-00000001',
        'USR-00000001',
      );
    });

    it('should pass all update fields to repository', async () => {
      // Arrange
      const command = new UpdatePortfolioCommand(
        'PTF-00000001',
        'USR-00000001',
        'New Name',
        'New Description',
        RiskLevel.LOW,
        'admin',
        TEST_IPS.DEFAULT,
      );

      repository.isOwner.mockResolvedValue(true);
      repository.update.mockResolvedValue(mockPortfolio as any);

      // Act
      await handler.execute(command);

      // Assert
      expect(repository.update).toHaveBeenCalledWith('PTF-00000001', {
        name: 'New Name',
        description: 'New Description',
        riskLevel: RiskLevel.LOW,
        updatedBy: 'admin',
        updatedIp: TEST_IPS.DEFAULT,
      });
    });

    it('should update only provided fields', async () => {
      // Arrange
      const command = new UpdatePortfolioCommand(
        'PTF-00000001',
        'USR-00000001',
        'Updated Name Only',
      );

      repository.isOwner.mockResolvedValue(true);
      repository.update.mockResolvedValue({
        ...mockPortfolio,
        name: 'Updated Name Only',
      } as any);

      // Act
      await handler.execute(command);

      // Assert
      expect(repository.update).toHaveBeenCalledWith(
        'PTF-00000001',
        expect.objectContaining({
          name: 'Updated Name Only',
        }),
      );
    });

    it('should skip ownership check when userId is undefined (admin access)', async () => {
      // Arrange
      const command = new UpdatePortfolioCommand(
        'PTF-00000001',
        undefined,
        'Admin Update',
        'Admin Description',
        RiskLevel.HIGH,
        'admin',
        TEST_IPS.DEFAULT,
      );

      repository.update.mockResolvedValue({
        ...mockPortfolio,
        name: 'Admin Update',
      } as any);

      // Act
      const result = await handler.execute(command);

      // Assert
      expect(result.name).toBe('Admin Update');
      expect(repository.isOwner).not.toHaveBeenCalled();
      expect(repository.findById).not.toHaveBeenCalled();
      expect(repository.update).toHaveBeenCalledWith('PTF-00000001', {
        name: 'Admin Update',
        description: 'Admin Description',
        riskLevel: RiskLevel.HIGH,
        updatedBy: 'admin',
        updatedIp: TEST_IPS.DEFAULT,
      });
    });
  });
});
