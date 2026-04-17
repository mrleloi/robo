import { CommandBus, QueryBus } from '@nestjs/cqrs';
import { setupControllerTest } from '@test/helpers';
import { PortfolioController } from '@presentation/http/portfolio/controllers/portfolio.controller';
import { GetMyPortfoliosQuery } from '@core/application/portfolio/queries/get-my-portfolios/get-my-portfolios.query';
import { GetPortfolioByIdQuery } from '@core/application/portfolio/queries/get-portfolio-by-id/get-portfolio-by-id.query';
import { GetAllPortfoliosQuery } from '@core/application/portfolio/queries/get-all-portfolios/get-all-portfolios.query';
import { UpdatePortfolioCommand } from '@core/application/portfolio/commands/update-portfolio/update-portfolio.command';
import { DeletePortfolioCommand } from '@core/application/portfolio/commands/delete-portfolio/delete-portfolio.command';
import { RiskLevel } from '@persistence/entities/enums/holdings.enum';
import type {
  PaginatedPortfolioResult,
  PortfolioWithRequestStatus,
} from '@core/application/portfolio-request/ports';
import type { PortfolioEntity } from '@persistence/entities/portfolio/portfolio.entity';
import {
  QueryMyPortfoliosDto,
  QueryAllPortfoliosDto,
  UpdatePortfolioDto,
} from '@presentation/http/portfolio/dto';

describe('PortfolioController', () => {
  let controller: PortfolioController;
  let commandBus: jest.Mocked<CommandBus>;
  let queryBus: jest.Mocked<QueryBus>;

  const mockUser = {
    id: 'USR-00000001',
    username: 'testuser',
  };

  const mockRequest = {
    user: mockUser,
    ip: '127.0.0.1',
  };

  const mockAdminUser = {
    id: 'USR-00000001',
    username: 'admin',
    permissions: [{ code: 'portfolios:read' }],
  };

  const mockAdminRequest = {
    user: mockAdminUser,
    ip: '127.0.0.1',
  };

  const mockPortfolioEntity: PortfolioEntity = {
    id: 'PTF-00000001',
    name: 'Test Portfolio',
    description: 'Test Description',
    companyId: 'CMP-00000001',
    agentId: null,
    riskLevel: RiskLevel.MEDIUM,
    createdBy: 'system',
    createdAt: new Date(),
    createdIp: '127.0.0.1',
    updatedBy: null,
    updatedAt: new Date(),
    updatedIp: null,
    deletedAt: null,
  } as PortfolioEntity;

  const mockPortfolioResult: PortfolioWithRequestStatus = {
    portfolio: mockPortfolioEntity,
    userName: 'Test User',
  };

  const mockPaginatedResult: PaginatedPortfolioResult = {
    data: [mockPortfolioResult],
    total: 1,
    page: 1,
    limit: 10,
    totalPages: 1,
  };

  beforeEach(async () => {
    const setup = await setupControllerTest(PortfolioController);
    controller = setup.controller;
    commandBus = setup.commandBus;
    queryBus = setup.queryBus;
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('getAllPortfolios', () => {
    it('should return paginated portfolios for admin', async () => {
      const query: QueryAllPortfoliosDto = {};

      queryBus.execute.mockResolvedValue(mockPaginatedResult);

      const result = await controller.getAllPortfolios(query as any);

      expect(result.data).toHaveLength(1);
      expect(result.total).toBe(1);
      expect(queryBus.execute).toHaveBeenCalledWith(
        expect.any(GetAllPortfoliosQuery),
      );
    });

    it('should pass search filter', async () => {
      const query: QueryAllPortfoliosDto = {
        search: 'Growth',
      };

      queryBus.execute.mockResolvedValue(mockPaginatedResult);

      await controller.getAllPortfolios(query as any);

      expect(queryBus.execute).toHaveBeenCalledWith(
        new GetAllPortfoliosQuery(
          undefined,
          undefined,
          undefined,
          undefined,
          'Growth',
          undefined,
          undefined,
        ),
      );
    });

    it('should pass riskLevel and companyId filters', async () => {
      const query: QueryAllPortfoliosDto = {
        riskLevel: 'high',
        companyId: 'CMP-00000001',
      };

      queryBus.execute.mockResolvedValue(mockPaginatedResult);

      await controller.getAllPortfolios(query as any);

      expect(queryBus.execute).toHaveBeenCalledWith(
        new GetAllPortfoliosQuery(
          undefined,
          undefined,
          undefined,
          undefined,
          undefined,
          'high',
          'CMP-00000001',
        ),
      );
    });

    it('should pass pagination parameters', async () => {
      const query: QueryAllPortfoliosDto = {
        page: 2,
        limit: 10,
        sortBy: 'name',
        sortOrder: 'ASC',
      };

      queryBus.execute.mockResolvedValue({
        ...mockPaginatedResult,
        page: 2,
        limit: 10,
      });

      await controller.getAllPortfolios(query as any);

      expect(queryBus.execute).toHaveBeenCalledWith(
        new GetAllPortfoliosQuery(
          2,
          10,
          'name',
          'ASC',
          undefined,
          undefined,
          undefined,
        ),
      );
    });

    it('should return empty result when no portfolios exist', async () => {
      queryBus.execute.mockResolvedValue({
        data: [],
        total: 0,
        page: 1,
        limit: 20,
        totalPages: 0,
      });

      const result = await controller.getAllPortfolios({} as any);

      expect(result.data).toEqual([]);
      expect(result.total).toBe(0);
    });
  });

  describe('getMyPortfolios', () => {
    it('should return paginated portfolios for user', async () => {
      const query: QueryMyPortfoliosDto = {};

      queryBus.execute.mockResolvedValue(mockPaginatedResult);

      const result = await controller.getMyPortfolios(query, mockRequest);

      expect(result.data).toHaveLength(1);
      expect(result.total).toBe(1);
      expect(queryBus.execute).toHaveBeenCalledWith(
        expect.any(GetMyPortfoliosQuery),
      );
    });

    it('should support pagination parameters', async () => {
      const query: QueryMyPortfoliosDto = {
        page: 2,
        limit: 20,
      };

      queryBus.execute.mockResolvedValue({
        ...mockPaginatedResult,
        page: 2,
        limit: 20,
      });

      await controller.getMyPortfolios(query, mockRequest);

      expect(queryBus.execute).toHaveBeenCalledWith(
        new GetMyPortfoliosQuery(mockUser.id, 2, 20, undefined, undefined),
      );
    });

    it('should support sorting', async () => {
      const query: QueryMyPortfoliosDto = {
        sortBy: 'name',
        sortOrder: 'ASC',
      };

      queryBus.execute.mockResolvedValue(mockPaginatedResult);

      await controller.getMyPortfolios(query, mockRequest);

      expect(queryBus.execute).toHaveBeenCalledWith(
        new GetMyPortfoliosQuery(
          mockUser.id,
          undefined,
          undefined,
          'name',
          'ASC',
        ),
      );
    });

    it('should return empty array when no portfolios', async () => {
      queryBus.execute.mockResolvedValue({
        data: [],
        total: 0,
        page: 1,
        limit: 10,
        totalPages: 0,
      });

      const result = await controller.getMyPortfolios({}, mockRequest);

      expect(result.data).toEqual([]);
      expect(result.total).toBe(0);
    });
  });

  describe('getPortfolioById', () => {
    it('should return portfolio by id', async () => {
      queryBus.execute.mockResolvedValue(mockPortfolioResult);

      const result = await controller.getPortfolioById(
        'PTF-00000001',
        mockRequest,
      );

      expect(result.id).toBe('PTF-00000001');
      expect(queryBus.execute).toHaveBeenCalledWith(
        new GetPortfolioByIdQuery('PTF-00000001', mockUser.id),
      );
    });

    it('should propagate not found errors', async () => {
      queryBus.execute.mockRejectedValue(new Error('Portfolio not found'));

      await expect(
        controller.getPortfolioById('PTF-99999999', mockRequest),
      ).rejects.toThrow('Portfolio not found');
    });

    it('should skip userId for admin users with portfolios:read permission', async () => {
      queryBus.execute.mockResolvedValue(mockPortfolioResult);

      await controller.getPortfolioById('PTF-00000001', mockAdminRequest);

      expect(queryBus.execute).toHaveBeenCalledWith(
        new GetPortfolioByIdQuery('PTF-00000001', undefined),
      );
    });

    it('should pass userId for regular users without permission', async () => {
      queryBus.execute.mockResolvedValue(mockPortfolioResult);

      await controller.getPortfolioById('PTF-00000001', mockRequest);

      expect(queryBus.execute).toHaveBeenCalledWith(
        new GetPortfolioByIdQuery('PTF-00000001', mockUser.id),
      );
    });
  });

  describe('updatePortfolio', () => {
    it('should update portfolio successfully', async () => {
      const dto: UpdatePortfolioDto = {
        name: 'Updated Name',
        description: 'Updated Description',
        riskLevel: RiskLevel.HIGH,
      };

      commandBus.execute.mockResolvedValue(undefined);
      queryBus.execute.mockResolvedValue({
        ...mockPortfolioResult,
        portfolio: {
          ...mockPortfolioResult.portfolio,
          name: 'Updated Name',
        },
      });

      const result = await controller.updatePortfolio(
        'PTF-00000001',
        dto,
        mockRequest,
      );

      expect(result.name).toBe('Updated Name');
      expect(commandBus.execute).toHaveBeenCalledWith(
        new UpdatePortfolioCommand(
          'PTF-00000001',
          mockUser.id,
          dto.name,
          dto.description,
          dto.riskLevel,
          mockUser.id,
          mockRequest.ip,
        ),
      );
    });

    it('should update with partial data', async () => {
      const dto: UpdatePortfolioDto = {
        name: 'Only Name',
      };

      commandBus.execute.mockResolvedValue(undefined);
      queryBus.execute.mockResolvedValue(mockPortfolioResult);

      await controller.updatePortfolio('PTF-00000001', dto, mockRequest);

      expect(commandBus.execute).toHaveBeenCalledWith(
        new UpdatePortfolioCommand(
          'PTF-00000001',
          mockUser.id,
          'Only Name',
          undefined,
          undefined,
          mockUser.id,
          mockRequest.ip,
        ),
      );
    });

    it('should propagate access denied errors', async () => {
      const dto: UpdatePortfolioDto = {
        name: 'New Name',
      };

      commandBus.execute.mockRejectedValue(
        new Error('Access denied to portfolio'),
      );

      await expect(
        controller.updatePortfolio('PTF-00000001', dto, mockRequest),
      ).rejects.toThrow('Access denied to portfolio');
    });

    it('should skip userId for admin users with portfolios:update permission', async () => {
      const dto: UpdatePortfolioDto = {
        name: 'Admin Update',
      };

      const adminWithUpdate = {
        user: {
          id: 'USR-00000001',
          username: 'admin',
          permissions: [{ code: 'portfolios:update' }],
        },
        ip: '127.0.0.1',
      };

      commandBus.execute.mockResolvedValue(undefined);
      queryBus.execute.mockResolvedValue(mockPortfolioResult);

      await controller.updatePortfolio('PTF-00000001', dto, adminWithUpdate);

      expect(commandBus.execute).toHaveBeenCalledWith(
        new UpdatePortfolioCommand(
          'PTF-00000001',
          undefined,
          'Admin Update',
          undefined,
          undefined,
          'USR-00000001',
          '127.0.0.1',
        ),
      );
    });
  });

  describe('deletePortfolio', () => {
    it('should delete portfolio successfully', async () => {
      commandBus.execute.mockResolvedValue(undefined);

      await controller.deletePortfolio('PTF-00000001', mockRequest);

      expect(commandBus.execute).toHaveBeenCalledWith(
        new DeletePortfolioCommand('PTF-00000001', mockUser.id),
      );
    });

    it('should propagate not found errors', async () => {
      commandBus.execute.mockRejectedValue(new Error('Portfolio not found'));

      await expect(
        controller.deletePortfolio('PTF-99999999', mockRequest),
      ).rejects.toThrow('Portfolio not found');
    });

    it('should propagate access denied errors', async () => {
      commandBus.execute.mockRejectedValue(
        new Error('Access denied to portfolio'),
      );

      await expect(
        controller.deletePortfolio('PTF-00000001', mockRequest),
      ).rejects.toThrow('Access denied to portfolio');
    });
  });
});
