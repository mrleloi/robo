import { CommandBus, QueryBus } from '@nestjs/cqrs';
import { NotFoundException } from '@nestjs/common';
import { Decimal } from 'decimal.js';
import { setupControllerTest } from '@test/helpers';
import { PortfolioTemplateController } from '@presentation/http/portfolio-template/controllers/portfolio-template.controller';
import { CreateTemplateCommand } from '@core/application/portfolio-template/commands/create-template/create-template.command';
import { UpdateTemplateCommand } from '@core/application/portfolio-template/commands/update-template/update-template.command';
import { DeleteTemplateCommand } from '@core/application/portfolio-template/commands/delete-template/delete-template.command';
import { CopyTemplateCommand } from '@core/application/portfolio-template/commands/copy-template/copy-template.command';
import { GetTemplatesQuery } from '@core/application/portfolio-template/queries/get-templates/get-templates.query';
import { GetTemplateQuery } from '@core/application/portfolio-template/queries/get-template/get-template.query';
import { RiskLevel } from '@persistence/entities/enums/holdings.enum';
import {
  CreatePortfolioTemplateDto,
  UpdatePortfolioTemplateDto,
  CopyPortfolioTemplateDto,
  QueryPortfolioTemplatesDto,
} from '@presentation/http/portfolio-template/dto';

describe('PortfolioTemplateController', () => {
  let controller: PortfolioTemplateController;
  let commandBus: jest.Mocked<CommandBus>;
  let queryBus: jest.Mocked<QueryBus>;

  const mockTemplate = {
    id: 'TPL-00000001',
    name: 'Test Template',
    description: 'Test Description',
    companyId: 'CMP-00000001',
    riskLevel: RiskLevel.MEDIUM,
    details: [
      { lineId: 1, instrumentId: 'INS-00000001', weightage: new Decimal(0.5) },
      { lineId: 2, instrumentId: 'INS-00000002', weightage: new Decimal(0.5) },
    ],
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockPaginatedResult = {
    data: [mockTemplate],
    total: 1,
    page: 1,
    limit: 10,
    totalPages: 1,
  };

  beforeEach(async () => {
    const setup = await setupControllerTest(PortfolioTemplateController);
    controller = setup.controller;
    commandBus = setup.commandBus;
    queryBus = setup.queryBus;
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('createTemplate', () => {
    it('should create template successfully', async () => {
      const dto: CreatePortfolioTemplateDto = {
        name: 'New Template',
        companyId: 'CMP-00000001',
        riskLevel: RiskLevel.MEDIUM,
        details: [{ lineId: 1, instrumentId: 'INS-00000001', weightage: 100 }],
        description: 'Description',
      };

      commandBus.execute.mockResolvedValue(mockTemplate);

      const result = await controller.createTemplate(dto);

      expect(result.id).toBeDefined();
      expect(commandBus.execute).toHaveBeenCalledWith(
        new CreateTemplateCommand(
          dto.name,
          dto.companyId,
          dto.riskLevel,
          dto.details,
          dto.description,
        ),
      );
    });

    it('should propagate validation errors', async () => {
      const dto: CreatePortfolioTemplateDto = {
        name: 'Invalid Template',
        companyId: 'CMP-00000001',
        riskLevel: RiskLevel.MEDIUM,
        details: [{ lineId: 1, instrumentId: 'INS-00000001', weightage: 50 }],
      };

      commandBus.execute.mockRejectedValue(
        new Error('Total weightage must equal 100'),
      );

      await expect(controller.createTemplate(dto)).rejects.toThrow(
        'Total weightage must equal 100',
      );
    });
  });

  describe('getTemplates', () => {
    it('should return paginated templates', async () => {
      const query: QueryPortfolioTemplatesDto = {};

      queryBus.execute.mockResolvedValue(mockPaginatedResult);

      const result = await controller.getTemplates(query);

      expect(result.data).toHaveLength(1);
      expect(result.total).toBe(1);
      expect(queryBus.execute).toHaveBeenCalledWith(
        new GetTemplatesQuery(
          1,
          10,
          {
            companyId: undefined,
            riskLevel: undefined,
            search: undefined,
          },
          null,
        ),
      );
    });

    it('should support filtering', async () => {
      const query: QueryPortfolioTemplatesDto = {
        companyId: 'CMP-00000001',
        riskLevel: RiskLevel.HIGH,
        search: 'test',
      };

      queryBus.execute.mockResolvedValue(mockPaginatedResult);

      await controller.getTemplates(query);

      expect(queryBus.execute).toHaveBeenCalledWith(
        new GetTemplatesQuery(
          1,
          10,
          {
            companyId: 'CMP-00000001',
            riskLevel: RiskLevel.HIGH,
            search: 'test',
          },
          null,
        ),
      );
    });

    it('should support pagination', async () => {
      const query: QueryPortfolioTemplatesDto = {
        page: 2,
        limit: 20,
      };

      queryBus.execute.mockResolvedValue(mockPaginatedResult);

      await controller.getTemplates(query);

      expect(queryBus.execute).toHaveBeenCalledWith(
        new GetTemplatesQuery(2, 20, expect.any(Object), null),
      );
    });

    it('should support sorting', async () => {
      const query: QueryPortfolioTemplatesDto = {
        orderBy: 'name',
        order: 'ASC',
      };

      queryBus.execute.mockResolvedValue(mockPaginatedResult);

      await controller.getTemplates(query);

      expect(queryBus.execute).toHaveBeenCalledWith(
        new GetTemplatesQuery(1, 10, expect.any(Object), {
          orderBy: 'name',
          order: 'ASC',
        }),
      );
    });
  });

  describe('getTemplate', () => {
    it('should return template by id', async () => {
      queryBus.execute.mockResolvedValue(mockTemplate);

      const result = await controller.getTemplate('TPL-00000001');

      expect(result.id).toBe('TPL-00000001');
      expect(queryBus.execute).toHaveBeenCalledWith(
        new GetTemplateQuery('TPL-00000001'),
      );
    });

    it('should throw NotFoundException when template not found', async () => {
      queryBus.execute.mockResolvedValue(null);

      await expect(controller.getTemplate('TPL-99999999')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('updateTemplate', () => {
    it('should update template successfully', async () => {
      const dto: UpdatePortfolioTemplateDto = {
        name: 'Updated Template',
        description: 'Updated Description',
        riskLevel: RiskLevel.HIGH,
      };

      commandBus.execute.mockResolvedValue({
        ...mockTemplate,
        name: 'Updated Template',
      });

      const result = await controller.updateTemplate('TPL-00000001', dto);

      expect(result.id).toBeDefined();
      expect(commandBus.execute).toHaveBeenCalledWith(
        new UpdateTemplateCommand(
          'TPL-00000001',
          dto.name,
          dto.description,
          dto.riskLevel,
          undefined,
        ),
      );
    });

    it('should update with details', async () => {
      const dto: UpdatePortfolioTemplateDto = {
        details: [{ lineId: 1, instrumentId: 'INS-00000003', weightage: 100 }],
      };

      commandBus.execute.mockResolvedValue(mockTemplate);

      await controller.updateTemplate('TPL-00000001', dto);

      expect(commandBus.execute).toHaveBeenCalledWith(
        new UpdateTemplateCommand(
          'TPL-00000001',
          undefined,
          undefined,
          undefined,
          dto.details,
        ),
      );
    });

    it('should propagate not found errors', async () => {
      const dto: UpdatePortfolioTemplateDto = {
        name: 'New Name',
      };

      commandBus.execute.mockRejectedValue(new Error('Template not found'));

      await expect(
        controller.updateTemplate('TPL-99999999', dto),
      ).rejects.toThrow('Template not found');
    });
  });

  describe('deleteTemplate', () => {
    it('should delete template successfully', async () => {
      commandBus.execute.mockResolvedValue(undefined);

      await controller.deleteTemplate('TPL-00000001');

      expect(commandBus.execute).toHaveBeenCalledWith(
        new DeleteTemplateCommand('TPL-00000001'),
      );
    });

    it('should propagate not found errors', async () => {
      commandBus.execute.mockRejectedValue(new Error('Template not found'));

      await expect(controller.deleteTemplate('TPL-99999999')).rejects.toThrow(
        'Template not found',
      );
    });
  });

  describe('copyTemplate', () => {
    it('should copy template successfully', async () => {
      const dto: CopyPortfolioTemplateDto = {
        name: 'Copied Template',
        description: 'Copied Description',
      };

      commandBus.execute.mockResolvedValue({
        ...mockTemplate,
        id: 'TPL-00000002',
        name: 'Copied Template',
      });

      const result = await controller.copyTemplate('TPL-00000001', dto);

      expect(result.id).toBeDefined();
      expect(commandBus.execute).toHaveBeenCalledWith(
        new CopyTemplateCommand('TPL-00000001', dto.name, dto.description),
      );
    });

    it('should copy without description', async () => {
      const dto: CopyPortfolioTemplateDto = {
        name: 'Copied Template',
      };

      commandBus.execute.mockResolvedValue(mockTemplate);

      await controller.copyTemplate('TPL-00000001', dto);

      expect(commandBus.execute).toHaveBeenCalledWith(
        new CopyTemplateCommand('TPL-00000001', dto.name, undefined),
      );
    });

    it('should propagate source not found errors', async () => {
      const dto: CopyPortfolioTemplateDto = {
        name: 'Copy Name',
      };

      commandBus.execute.mockRejectedValue(
        new Error('Source template not found'),
      );

      await expect(
        controller.copyTemplate('TPL-99999999', dto),
      ).rejects.toThrow('Source template not found');
    });
  });
});
