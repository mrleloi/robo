import { UpdatePortfolioStrategyHandler } from '@core/application/portfolio/commands/update-portfolio-strategy/update-portfolio-strategy.handler';
import { UpdatePortfolioStrategyCommand } from '@core/application/portfolio/commands/update-portfolio-strategy/update-portfolio-strategy.command';
import { UpdatePortfolioStrategyResult } from '@core/application/portfolio/commands/update-portfolio-strategy/update-portfolio-strategy.result';
import { NoExistingStrategyError } from '@core/domain/portfolio/errors';
import { RiskLevel } from '@persistence/entities/enums/holdings.enum';

describe('UpdatePortfolioStrategyHandler', () => {
  let handler: UpdatePortfolioStrategyHandler;
  let portfolioRepository: any;
  let portfolioDetailRepository: any;
  let portfolioAccountService: any;
  let dataSource: any;
  let logger: any;

  const mockQueryRunner = {
    connect: jest.fn(),
    startTransaction: jest.fn(),
    commitTransaction: jest.fn(),
    rollbackTransaction: jest.fn(),
    release: jest.fn(),
  };

  const mockCurrentPortfolio = {
    id: 'portfolio-current',
    companyId: 'company-1',
    riskLevel: RiskLevel.LOW,
    name: 'Portfolio - low',
    isPrimary: true,
    createdBy: 'user-123',
  };

  beforeEach(() => {
    portfolioRepository = {
      findPrimaryByUserId: jest.fn(),
      update: jest.fn(),
    };

    portfolioDetailRepository = {
      deleteByPortfolioId: jest.fn(),
    };

    portfolioAccountService = {
      copyPortfolioDetailsFromModel: jest.fn(),
    };

    dataSource = {
      createQueryRunner: jest.fn().mockReturnValue(mockQueryRunner),
    };

    logger = {
      setContext: jest.fn(),
      info: jest.fn(),
      warn: jest.fn(),
      error: jest.fn(),
    };

    Object.values(mockQueryRunner).forEach((fn) => fn.mockReset());

    handler = new UpdatePortfolioStrategyHandler(
      portfolioRepository,
      portfolioDetailRepository,
      portfolioAccountService,
      dataSource,
      logger,
    );
  });

  describe('execute - success: strategy change', () => {
    it('should update portfolio riskLevel, delete old details, and copy new details', async () => {
      portfolioRepository.findPrimaryByUserId.mockResolvedValue(
        mockCurrentPortfolio,
      );
      const updatedPortfolio = {
        ...mockCurrentPortfolio,
        riskLevel: RiskLevel.HIGH,
      };
      portfolioRepository.update.mockResolvedValue(updatedPortfolio);

      const command = new UpdatePortfolioStrategyCommand(
        'user-123',
        RiskLevel.HIGH,
      );
      const result = await handler.execute(command);

      expect(result).toBeInstanceOf(UpdatePortfolioStrategyResult);
      expect(result.portfolio.riskLevel).toBe(RiskLevel.HIGH);
      expect(portfolioRepository.update).toHaveBeenCalledWith(
        'portfolio-current',
        expect.objectContaining({
          riskLevel: RiskLevel.HIGH,
          updatedBy: 'user-123',
        }),
      );
      expect(
        portfolioDetailRepository.deleteByPortfolioId,
      ).toHaveBeenCalledWith('portfolio-current');
      expect(
        portfolioAccountService.copyPortfolioDetailsFromModel,
      ).toHaveBeenCalledWith(
        'portfolio-current',
        'company-1',
        RiskLevel.HIGH,
        'user-123',
      );
    });

    it('should allow downgrade from HIGH to LOW', async () => {
      portfolioRepository.findPrimaryByUserId.mockResolvedValue({
        ...mockCurrentPortfolio,
        riskLevel: RiskLevel.HIGH,
      });
      portfolioRepository.update.mockResolvedValue({
        ...mockCurrentPortfolio,
        riskLevel: RiskLevel.LOW,
      });

      const command = new UpdatePortfolioStrategyCommand(
        'user-123',
        RiskLevel.LOW,
      );
      const result = await handler.execute(command);

      expect(result.portfolio.riskLevel).toBe(RiskLevel.LOW);
    });

    it('should commit transaction on success', async () => {
      portfolioRepository.findPrimaryByUserId.mockResolvedValue(
        mockCurrentPortfolio,
      );
      portfolioRepository.update.mockResolvedValue({
        ...mockCurrentPortfolio,
        riskLevel: RiskLevel.HIGH,
      });

      await handler.execute(
        new UpdatePortfolioStrategyCommand('user-123', RiskLevel.HIGH),
      );

      expect(mockQueryRunner.commitTransaction).toHaveBeenCalled();
      expect(mockQueryRunner.rollbackTransaction).not.toHaveBeenCalled();
      expect(mockQueryRunner.release).toHaveBeenCalled();
    });
  });

  describe('execute - no-op: same risk level', () => {
    it('should return current portfolio without transaction when risk level is unchanged', async () => {
      portfolioRepository.findPrimaryByUserId.mockResolvedValue(
        mockCurrentPortfolio,
      );

      const command = new UpdatePortfolioStrategyCommand(
        'user-123',
        RiskLevel.LOW,
      );
      const result = await handler.execute(command);

      expect(result.portfolio).toBe(mockCurrentPortfolio);
      expect(portfolioRepository.update).not.toHaveBeenCalled();
      expect(
        portfolioDetailRepository.deleteByPortfolioId,
      ).not.toHaveBeenCalled();
      expect(mockQueryRunner.connect).not.toHaveBeenCalled();
    });
  });

  describe('execute - error: no primary portfolio', () => {
    it('should throw NoExistingStrategyError', async () => {
      portfolioRepository.findPrimaryByUserId.mockResolvedValue(null);

      await expect(
        handler.execute(
          new UpdatePortfolioStrategyCommand('user-123', RiskLevel.HIGH),
        ),
      ).rejects.toThrow(NoExistingStrategyError);
    });
  });

  describe('execute - error: transaction rollback', () => {
    it('should rollback and release on failure', async () => {
      portfolioRepository.findPrimaryByUserId.mockResolvedValue(
        mockCurrentPortfolio,
      );
      portfolioRepository.update.mockRejectedValue(new Error('DB error'));

      await expect(
        handler.execute(
          new UpdatePortfolioStrategyCommand('user-123', RiskLevel.HIGH),
        ),
      ).rejects.toThrow('DB error');

      expect(mockQueryRunner.rollbackTransaction).toHaveBeenCalled();
      expect(mockQueryRunner.release).toHaveBeenCalled();
    });
  });
});
