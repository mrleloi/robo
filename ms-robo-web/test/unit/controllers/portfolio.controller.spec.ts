import { Test, TestingModule } from '@nestjs/testing';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import { PortfolioController } from '@presentation/http/portfolio/controllers/portfolio.controller';
import { TrAccessService } from '@core/application/shared/services/tr-access.service';
import { GetMyPortfoliosQuery } from '@core/application/portfolio/queries/get-my-portfolios/get-my-portfolios.query';
import { GetPortfolioByIdQuery } from '@core/application/portfolio/queries/get-portfolio-by-id/get-portfolio-by-id.query';
import { UpdatePortfolioCommand } from '@core/application/portfolio/commands/update-portfolio/update-portfolio.command';
import { DeletePortfolioCommand } from '@core/application/portfolio/commands/delete-portfolio/delete-portfolio.command';
import { RiskLevel } from '@infrastructure/persistence/entities/enums/holdings.enum';
import { TEST_IP } from '../utils/test-builder';

describe('PortfolioController', () => {
  let controller: PortfolioController;
  let commandBus: jest.Mocked<CommandBus>;
  let queryBus: jest.Mocked<QueryBus>;

  beforeEach(async () => {
    commandBus = {
      execute: jest.fn(),
    } as unknown as jest.Mocked<CommandBus>;

    queryBus = {
      execute: jest.fn(),
    } as unknown as jest.Mocked<QueryBus>;

    const module: TestingModule = await Test.createTestingModule({
      controllers: [PortfolioController],
      providers: [
        { provide: CommandBus, useValue: commandBus },
        { provide: QueryBus, useValue: queryBus },
        {
          provide: TrAccessService,
          useValue: {
            resolveUserId: jest
              .fn()
              .mockImplementation((_req, userId) => userId ?? _req.user.id),
          },
        },
      ],
    }).compile();

    controller = module.get<PortfolioController>(PortfolioController);
  });

  describe('getMyPortfolios', () => {
    it('should execute GetMyPortfoliosQuery with correct parameters', async () => {
      const userId = 'user-123';
      const query = {
        page: 1,
        limit: 10,
        sortBy: 'createdAt',
        sortOrder: 'DESC' as const,
      };
      const mockResult = {
        data: [
          {
            portfolio: {
              id: 'ptf-1',
              name: 'Test Portfolio',
              description: 'Description',
              riskLevel: 'medium',
              userId: 'user-123',
              status: 'draft',
              isPrimary: true,
              createdAt: new Date(),
              updatedAt: new Date(),
            },
            requestId: 'req-1',
            requestStatus: 'APPROVED',
            submission: null,
            details: [],
          },
        ],
        total: 1,
        page: 1,
        limit: 10,
        totalPages: 1,
      };

      queryBus.execute.mockResolvedValue(mockResult);

      const request = { user: { id: userId } };
      const result = await controller.getMyPortfolios(query, request);

      expect(queryBus.execute).toHaveBeenCalledWith(
        expect.any(GetMyPortfoliosQuery),
      );
      expect(result.total).toBe(1);
      expect(result.data).toHaveLength(1);
      expect(result.data[0].id).toBe('ptf-1');
    });

    it('should return empty when no portfolios found', async () => {
      const mockResult = {
        data: [],
        total: 0,
        page: 1,
        limit: 10,
        totalPages: 0,
      };

      queryBus.execute.mockResolvedValue(mockResult);

      const request = { user: { id: 'user-123' } };
      const result = await controller.getMyPortfolios({}, request);

      expect(result.data).toEqual([]);
      expect(result.total).toBe(0);
    });

    it('should map portfolio response correctly', async () => {
      const mockResult = {
        data: [
          {
            portfolio: {
              id: 'ptf-1',
              name: 'Portfolio Name',
              description: 'Portfolio Description',
              riskLevel: 'high',
              userId: 'user-123',
              status: 'active',
              isPrimary: false,
              createdAt: new Date('2024-01-01'),
              updatedAt: new Date('2024-01-02'),
            },
            requestId: 'req-1',
            requestStatus: 'PENDING_APPROVAL',
            submission: {
              id: 'sub-1',
              questionGoal: 'RISK_PROFILE',
              answerDate: new Date(),
              answers: [
                {
                  questionId: 'q-1',
                  questionName: 'Question 1',
                  questionDetail: 'Detail 1',
                  answer: 'Answer 1',
                },
              ],
            },
            details: [
              {
                id: 'detail-1',
                lineId: 1,
                name: 'Detail Name',
                instrumentId: 'ins-1',
                assetClass: 'EQUITY',
                market: 'NYSE',
                weightage: '0.25',
              },
            ],
          },
        ],
        total: 1,
        page: 1,
        limit: 10,
        totalPages: 1,
      };

      queryBus.execute.mockResolvedValue(mockResult);

      const request = { user: { id: 'user-123' } };
      const result = await controller.getMyPortfolios({}, request);

      const portfolio = result.data[0];
      expect(portfolio.name).toBe('Portfolio Name');
      expect(portfolio.riskLevel).toBe('high');
      expect(portfolio.submission).toBeDefined();
      expect(portfolio.submission?.answers).toHaveLength(1);
      expect(portfolio.details).toHaveLength(1);
      expect(portfolio.details?.[0].weightage).toBe(0.25);
    });
  });

  describe('getPortfolioById', () => {
    it('should execute GetPortfolioByIdQuery with correct parameters', async () => {
      const portfolioId = 'ptf-123';
      const userId = 'user-123';
      const mockResult = {
        portfolio: {
          id: portfolioId,
          name: 'Test Portfolio',
          description: 'Description',
          riskLevel: 'medium',
          userId,
          status: 'draft',
          isPrimary: true,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
        requestId: 'req-1',
        requestStatus: 'APPROVED',
        submission: null,
        details: [],
      };

      queryBus.execute.mockResolvedValue(mockResult);

      const request = { user: { id: userId } };
      const result = await controller.getPortfolioById(
        portfolioId,
        undefined,
        request,
      );

      expect(queryBus.execute).toHaveBeenCalledWith(
        new GetPortfolioByIdQuery(portfolioId, userId),
      );
      expect(result.id).toBe(portfolioId);
    });
  });

  describe('updatePortfolio', () => {
    it('should execute UpdatePortfolioCommand and return updated portfolio', async () => {
      const portfolioId = 'ptf-123';
      const userId = 'user-123';
      const userIp = TEST_IP;
      const updateDto = {
        name: 'Updated Name',
        description: 'Updated Description',
        riskLevel: RiskLevel.HIGH,
      };

      const mockResult = {
        portfolio: {
          id: portfolioId,
          name: updateDto.name,
          description: updateDto.description,
          riskLevel: updateDto.riskLevel,
          userId,
          status: 'active',
          isPrimary: true,
          createdAt: new Date(),
          updatedAt: new Date(),
        },
        requestId: null,
        requestStatus: null,
        submission: null,
        details: [],
      };

      commandBus.execute.mockResolvedValue(undefined);
      queryBus.execute.mockResolvedValue(mockResult);

      const request = { user: { id: userId }, ip: userIp };
      const result = await controller.updatePortfolio(
        portfolioId,
        updateDto,
        request,
      );

      expect(commandBus.execute).toHaveBeenCalledWith(
        new UpdatePortfolioCommand(
          portfolioId,
          userId,
          updateDto.name,
          updateDto.description,
          updateDto.riskLevel,
          userId,
          userIp,
        ),
      );
      expect(queryBus.execute).toHaveBeenCalledWith(
        new GetPortfolioByIdQuery(portfolioId, userId),
      );
      expect(result.name).toBe(updateDto.name);
    });
  });

  describe('deletePortfolio', () => {
    it('should execute DeletePortfolioCommand', async () => {
      const portfolioId = 'ptf-123';
      const userId = 'user-123';

      commandBus.execute.mockResolvedValue(undefined);

      const request = { user: { id: userId } };
      await controller.deletePortfolio(portfolioId, request);

      expect(commandBus.execute).toHaveBeenCalledWith(
        new DeletePortfolioCommand(portfolioId, userId),
      );
    });

    it('should return void after deletion', async () => {
      commandBus.execute.mockResolvedValue(undefined);

      const request = { user: { id: 'user-123' } };
      const result = await controller.deletePortfolio('ptf-123', request);

      expect(result).toBeUndefined();
    });
  });
});
