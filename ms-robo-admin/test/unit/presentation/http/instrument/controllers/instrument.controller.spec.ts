import { CommandBus, QueryBus } from '@nestjs/cqrs';
import { NotFoundException } from '@nestjs/common';
import { setupControllerTest } from '@test/helpers';
import { InstrumentController } from '@presentation/http/instrument/controllers/instrument.controller';
import { CreateInstrumentCommand } from '@core/application/instrument/commands/create-instrument/create-instrument.command';
import { UpdateInstrumentCommand } from '@core/application/instrument/commands/update-instrument/update-instrument.command';
import { DeleteInstrumentCommand } from '@core/application/instrument/commands/delete-instrument/delete-instrument.command';
import { BulkImportInstrumentsCommand } from '@core/application/instrument/commands/bulk-import-instruments/bulk-import-instruments.command';
import { GetInstrumentQuery } from '@core/application/instrument/queries/get-instrument/get-instrument.query';
import { GetInstrumentsQuery } from '@core/application/instrument/queries/get-instruments/get-instruments.query';
import { ExportInstrumentsQuery } from '@core/application/instrument/queries/export-instruments/export-instruments.query';
import {
  AssetClass,
  Market,
} from '@persistence/entities/enums/instrument.enum';
import { EntityStatus } from '@persistence/entities';
import {
  CreateInstrumentDto,
  UpdateInstrumentDto,
  QueryInstrumentsDto,
  BulkImportInstrumentsDto,
} from '@presentation/http/instrument/dto';

describe('InstrumentController', () => {
  let controller: InstrumentController;
  let commandBus: jest.Mocked<CommandBus>;
  let queryBus: jest.Mocked<QueryBus>;

  const mockInstrument = {
    id: 'INS-00000001',
    shortName: 'TST',
    name: 'Test Stock',
    ticker: 'TST',
    isin: 'SG1234567890',
    currency: 'SGD',
    size: 100,
    expiryDate: null,
    assetClass: AssetClass.EQUITY,
    market: Market.SGX,
    productClass: 'Stock',
    productType: 'Common',
    sector: 'Technology',
    riskLevel: 'MEDIUM',
    status: EntityStatus.ACTIVE,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockPaginatedResult = {
    data: [mockInstrument],
    total: 1,
    page: 1,
    limit: 10,
    totalPages: 1,
  };

  beforeEach(async () => {
    const setup = await setupControllerTest(InstrumentController);
    controller = setup.controller;
    commandBus = setup.commandBus;
    queryBus = setup.queryBus;
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('createInstrument', () => {
    it('should create instrument successfully', async () => {
      const dto: CreateInstrumentDto = {
        shortName: 'TST',
        name: 'Test Stock',
        ticker: 'TST',
        isin: 'SG1234567890',
        currency: 'SGD',
        size: 100,
        assetClass: AssetClass.EQUITY,
        market: Market.SGX,
        status: EntityStatus.ACTIVE,
      };

      commandBus.execute.mockResolvedValue(mockInstrument);

      const result = await controller.createInstrument(dto);

      expect(result.id).toBeDefined();
      expect(commandBus.execute).toHaveBeenCalledWith(
        expect.any(CreateInstrumentCommand),
      );
    });

    it('should propagate validation errors', async () => {
      const dto: CreateInstrumentDto = {
        shortName: 'TST',
        name: 'Test Stock',
        ticker: 'TST',
        isin: 'DUPLICATE',
        currency: 'SGD',
        size: 100,
        assetClass: AssetClass.EQUITY,
        market: Market.SGX,
        status: EntityStatus.ACTIVE,
      };

      commandBus.execute.mockRejectedValue(new Error('ISIN already exists'));

      await expect(controller.createInstrument(dto)).rejects.toThrow(
        'ISIN already exists',
      );
    });
  });

  describe('getInstruments', () => {
    it('should return paginated instruments', async () => {
      const query: QueryInstrumentsDto = {};

      queryBus.execute.mockResolvedValue(mockPaginatedResult);

      const result = await controller.getInstruments(query);

      expect(result.data).toHaveLength(1);
      expect(result.total).toBe(1);
      expect(queryBus.execute).toHaveBeenCalledWith(
        expect.any(GetInstrumentsQuery),
      );
    });

    it('should support filtering', async () => {
      const query: QueryInstrumentsDto = {
        assetClass: AssetClass.EQUITY,
        market: Market.SGX,
        status: EntityStatus.ACTIVE,
        search: 'test',
      };

      queryBus.execute.mockResolvedValue(mockPaginatedResult);

      await controller.getInstruments(query);

      expect(queryBus.execute).toHaveBeenCalledWith(
        new GetInstrumentsQuery(
          { page: 1, limit: 10 },
          {
            assetClass: AssetClass.EQUITY,
            market: Market.SGX,
            status: EntityStatus.ACTIVE,
            search: 'test',
          },
          null,
        ),
      );
    });

    it('should support pagination', async () => {
      const query: QueryInstrumentsDto = {
        page: 2,
        limit: 20,
      };

      queryBus.execute.mockResolvedValue(mockPaginatedResult);

      await controller.getInstruments(query);

      expect(queryBus.execute).toHaveBeenCalledWith(
        new GetInstrumentsQuery(
          { page: 2, limit: 20 },
          expect.any(Object),
          null,
        ),
      );
    });

    it('should support sorting', async () => {
      const query: QueryInstrumentsDto = {
        orderBy: 'name',
        order: 'ASC',
      };

      queryBus.execute.mockResolvedValue(mockPaginatedResult);

      await controller.getInstruments(query);

      expect(queryBus.execute).toHaveBeenCalledWith(
        new GetInstrumentsQuery({ page: 1, limit: 10 }, expect.any(Object), {
          orderBy: 'name',
          order: 'ASC',
        }),
      );
    });
  });

  describe('getInstrument', () => {
    it('should return instrument by id', async () => {
      queryBus.execute.mockResolvedValue(mockInstrument);

      const result = await controller.getInstrument('INS-00000001');

      expect(result.id).toBe('INS-00000001');
      expect(queryBus.execute).toHaveBeenCalledWith(
        new GetInstrumentQuery('INS-00000001'),
      );
    });

    it('should throw NotFoundException when not found', async () => {
      queryBus.execute.mockResolvedValue(null);

      await expect(controller.getInstrument('INS-99999999')).rejects.toThrow(
        NotFoundException,
      );
    });
  });

  describe('updateInstrument', () => {
    it('should update instrument successfully', async () => {
      const dto: UpdateInstrumentDto = {
        name: 'Updated Stock',
        status: EntityStatus.INACTIVE,
      };

      commandBus.execute.mockResolvedValue({
        ...mockInstrument,
        name: 'Updated Stock',
      });

      const result = await controller.updateInstrument('INS-00000001', dto);

      expect(result.id).toBeDefined();
      expect(commandBus.execute).toHaveBeenCalledWith(
        expect.any(UpdateInstrumentCommand),
      );
    });

    it('should propagate not found errors', async () => {
      const dto: UpdateInstrumentDto = {
        name: 'New Name',
      };

      commandBus.execute.mockRejectedValue(new Error('Instrument not found'));

      await expect(
        controller.updateInstrument('INS-99999999', dto),
      ).rejects.toThrow('Instrument not found');
    });
  });

  describe('deleteInstrument', () => {
    it('should delete instrument successfully', async () => {
      commandBus.execute.mockResolvedValue(undefined);

      await controller.deleteInstrument('INS-00000001');

      expect(commandBus.execute).toHaveBeenCalledWith(
        new DeleteInstrumentCommand('INS-00000001'),
      );
    });

    it('should propagate not found errors', async () => {
      commandBus.execute.mockRejectedValue(new Error('Instrument not found'));

      await expect(controller.deleteInstrument('INS-99999999')).rejects.toThrow(
        'Instrument not found',
      );
    });
  });

  describe('exportInstruments', () => {
    it('should export instruments as CSV by default', async () => {
      const mockExportResult = {
        contentType: 'text/csv',
        filename: 'instruments.csv',
        data: 'id,shortName,name\nINS-00000001,TST,Test Stock',
      };

      queryBus.execute.mockResolvedValue(mockExportResult);

      const mockRes = {
        setHeader: jest.fn(),
        send: jest.fn(),
      };

      const query: QueryInstrumentsDto = {};
      await controller.exportInstruments(query, mockRes as any);

      expect(queryBus.execute).toHaveBeenCalledWith(
        new ExportInstrumentsQuery('csv', {
          assetClass: undefined,
          market: undefined,
          status: undefined,
          search: undefined,
        }),
      );
      expect(mockRes.setHeader).toHaveBeenCalledWith(
        'Content-Type',
        'text/csv',
      );
      expect(mockRes.setHeader).toHaveBeenCalledWith(
        'Content-Disposition',
        'attachment; filename="instruments.csv"',
      );
      expect(mockRes.send).toHaveBeenCalledWith(mockExportResult.data);
    });

    it('should export instruments as JSON when specified', async () => {
      const mockExportResult = {
        contentType: 'application/json',
        filename: 'instruments.json',
        data: '[{"id":"INS-00000001","shortName":"TST","name":"Test Stock"}]',
      };

      queryBus.execute.mockResolvedValue(mockExportResult);

      const mockRes = {
        setHeader: jest.fn(),
        send: jest.fn(),
      };

      const query: QueryInstrumentsDto = { format: 'json' };
      await controller.exportInstruments(query, mockRes as any);

      expect(queryBus.execute).toHaveBeenCalledWith(
        new ExportInstrumentsQuery('json', expect.any(Object)),
      );
      expect(mockRes.setHeader).toHaveBeenCalledWith(
        'Content-Type',
        'application/json',
      );
    });

    it('should pass filters to export query', async () => {
      const mockExportResult = {
        contentType: 'text/csv',
        filename: 'instruments.csv',
        data: '',
      };

      queryBus.execute.mockResolvedValue(mockExportResult);

      const mockRes = {
        setHeader: jest.fn(),
        send: jest.fn(),
      };

      const query: QueryInstrumentsDto = {
        assetClass: AssetClass.EQUITY,
        market: Market.SGX,
        status: EntityStatus.ACTIVE,
        search: 'test',
      };
      await controller.exportInstruments(query, mockRes as any);

      expect(queryBus.execute).toHaveBeenCalledWith(
        new ExportInstrumentsQuery('csv', {
          assetClass: AssetClass.EQUITY,
          market: Market.SGX,
          status: EntityStatus.ACTIVE,
          search: 'test',
        }),
      );
    });
  });

  describe('bulkImport', () => {
    it('should import instruments from JSON file', async () => {
      const mockFile = {
        buffer: Buffer.from(
          JSON.stringify([
            { shortName: 'TST', name: 'Test Stock', ticker: 'TST' },
            { shortName: 'TST2', name: 'Test Stock 2', ticker: 'TST2' },
          ]),
        ),
        mimetype: 'application/json',
        originalname: 'instruments.json',
      } as Express.Multer.File;

      const mockImportResult = {
        total: 2,
        created: 2,
        updated: 0,
        failed: 0,
        errors: [],
      };

      commandBus.execute.mockResolvedValue(mockImportResult);

      const dto: BulkImportInstrumentsDto = { mode: 'create' };
      const result = await controller.bulkImport(mockFile, dto);

      expect(result.total).toBe(2);
      expect(result.created).toBe(2);
      expect(commandBus.execute).toHaveBeenCalledWith(
        new BulkImportInstrumentsCommand(
          [
            { shortName: 'TST', name: 'Test Stock', ticker: 'TST' },
            { shortName: 'TST2', name: 'Test Stock 2', ticker: 'TST2' },
          ],
          'create',
        ),
      );
    });

    it('should import instruments from CSV file', async () => {
      const csvContent =
        'shortName,name,ticker,size\nTST,Test Stock,TST,100\nTST2,Test Stock 2,TST2,200';
      const mockFile = {
        buffer: Buffer.from(csvContent),
        mimetype: 'text/csv',
        originalname: 'instruments.csv',
      } as Express.Multer.File;

      const mockImportResult = {
        total: 2,
        created: 2,
        updated: 0,
        failed: 0,
        errors: [],
      };

      commandBus.execute.mockResolvedValue(mockImportResult);

      const dto: BulkImportInstrumentsDto = {};
      const result = await controller.bulkImport(mockFile, dto);

      expect(result.total).toBe(2);
      expect(commandBus.execute).toHaveBeenCalledWith(
        new BulkImportInstrumentsCommand(
          expect.arrayContaining([
            expect.objectContaining({
              shortName: 'TST',
              name: 'Test Stock',
              size: 100,
            }),
            expect.objectContaining({
              shortName: 'TST2',
              name: 'Test Stock 2',
              size: 200,
            }),
          ]),
          'create',
        ),
      );
    });

    it('should handle upsert mode', async () => {
      const mockFile = {
        buffer: Buffer.from(
          JSON.stringify([{ shortName: 'TST', name: 'Test' }]),
        ),
        mimetype: 'application/json',
        originalname: 'instruments.json',
      } as Express.Multer.File;

      const mockImportResult = {
        total: 1,
        created: 0,
        updated: 1,
        failed: 0,
        errors: [],
      };

      commandBus.execute.mockResolvedValue(mockImportResult);

      const dto: BulkImportInstrumentsDto = { mode: 'upsert' };
      const result = await controller.bulkImport(mockFile, dto);

      expect(result.updated).toBe(1);
      expect(commandBus.execute).toHaveBeenCalledWith(
        new BulkImportInstrumentsCommand(expect.any(Array), 'upsert'),
      );
    });

    it('should return errors for failed imports', async () => {
      const mockFile = {
        buffer: Buffer.from(
          JSON.stringify([{ shortName: 'FAIL', name: 'Fail' }]),
        ),
        mimetype: 'application/json',
        originalname: 'instruments.json',
      } as Express.Multer.File;

      const mockImportResult = {
        total: 1,
        created: 0,
        updated: 0,
        failed: 1,
        errors: [{ row: 1, message: 'Invalid data' }],
      };

      commandBus.execute.mockResolvedValue(mockImportResult);

      const dto: BulkImportInstrumentsDto = {};
      const result = await controller.bulkImport(mockFile, dto);

      expect(result.failed).toBe(1);
      expect(result.errors).toHaveLength(1);
    });

    it('should handle CSV with quoted fields', async () => {
      const csvContent =
        'shortName,name,ticker\nTST,"Test, Stock with comma",TST';
      const mockFile = {
        buffer: Buffer.from(csvContent),
        mimetype: 'text/csv',
        originalname: 'instruments.csv',
      } as Express.Multer.File;

      const mockImportResult = {
        total: 1,
        created: 1,
        updated: 0,
        failed: 0,
        errors: [],
      };

      commandBus.execute.mockResolvedValue(mockImportResult);

      const dto: BulkImportInstrumentsDto = {};
      const result = await controller.bulkImport(mockFile, dto);

      expect(result.created).toBe(1);
      expect(commandBus.execute).toHaveBeenCalledWith(
        new BulkImportInstrumentsCommand(
          expect.arrayContaining([
            expect.objectContaining({ name: 'Test, Stock with comma' }),
          ]),
          'create',
        ),
      );
    });

    it('should handle CSV with escaped quotes', async () => {
      const csvContent =
        'shortName,name,ticker\nTST,"Test ""quoted"" Stock",TST';
      const mockFile = {
        buffer: Buffer.from(csvContent),
        mimetype: 'text/csv',
        originalname: 'instruments.csv',
      } as Express.Multer.File;

      const mockImportResult = {
        total: 1,
        created: 1,
        updated: 0,
        failed: 0,
        errors: [],
      };

      commandBus.execute.mockResolvedValue(mockImportResult);

      const dto: BulkImportInstrumentsDto = {};
      const result = await controller.bulkImport(mockFile, dto);

      expect(result.created).toBe(1);
      expect(commandBus.execute).toHaveBeenCalledWith(
        new BulkImportInstrumentsCommand(
          expect.arrayContaining([
            expect.objectContaining({ name: 'Test "quoted" Stock' }),
          ]),
          'create',
        ),
      );
    });

    it('should handle empty CSV file', async () => {
      const csvContent = 'shortName,name,ticker';
      const mockFile = {
        buffer: Buffer.from(csvContent),
        mimetype: 'text/csv',
        originalname: 'instruments.csv',
      } as Express.Multer.File;

      const mockImportResult = {
        total: 0,
        created: 0,
        updated: 0,
        failed: 0,
        errors: [],
      };

      commandBus.execute.mockResolvedValue(mockImportResult);

      const dto: BulkImportInstrumentsDto = {};
      const result = await controller.bulkImport(mockFile, dto);

      expect(result.total).toBe(0);
    });

    it('should detect JSON file by extension when mimetype is different', async () => {
      const mockFile = {
        buffer: Buffer.from(
          JSON.stringify([{ shortName: 'TST', name: 'Test' }]),
        ),
        mimetype: 'application/octet-stream',
        originalname: 'instruments.json',
      } as Express.Multer.File;

      const mockImportResult = {
        total: 1,
        created: 1,
        updated: 0,
        failed: 0,
        errors: [],
      };

      commandBus.execute.mockResolvedValue(mockImportResult);

      const dto: BulkImportInstrumentsDto = {};
      const result = await controller.bulkImport(mockFile, dto);

      expect(result.created).toBe(1);
    });
  });
});
