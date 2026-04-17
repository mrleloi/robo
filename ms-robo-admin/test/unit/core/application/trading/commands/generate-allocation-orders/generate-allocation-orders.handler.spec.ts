import { GenerateAllocationOrdersHandler } from '@core/application/trading/commands/generate-allocation-orders/generate-allocation-orders.handler';
import { GenerateAllocationOrdersCommand } from '@core/application/trading/commands/generate-allocation-orders/generate-allocation-orders.command';
import { GenerateAllocationOrdersResult } from '@core/application/trading/commands/generate-allocation-orders/generate-allocation-orders.result';
import { OrderStatus } from '@persistence/entities';
import { PriceRepository } from '@persistence/repositories';
import Decimal from 'decimal.js';
import {
  createMockAccountMovementRepository,
  createMockIdGeneratorPort,
  createMockSubmissionRepository,
  createMockPortfolioDetailRepository,
  createMockFnzOrderPort,
} from '@test/helpers';

describe('GenerateAllocationOrdersHandler', () => {
  let handler: GenerateAllocationOrdersHandler;
  let submissionRepository: ReturnType<typeof createMockSubmissionRepository>;
  let portfolioDetailRepository: ReturnType<
    typeof createMockPortfolioDetailRepository
  >;
  let idGenerator: ReturnType<typeof createMockIdGeneratorPort>;
  let fnzOrderPort: ReturnType<typeof createMockFnzOrderPort>;
  let movementRepository: ReturnType<
    typeof createMockAccountMovementRepository
  >;
  let priceRepository: jest.Mocked<PriceRepository>;

  beforeEach(() => {
    submissionRepository = createMockSubmissionRepository();
    portfolioDetailRepository = createMockPortfolioDetailRepository();
    idGenerator = createMockIdGeneratorPort();
    fnzOrderPort = createMockFnzOrderPort();
    movementRepository = createMockAccountMovementRepository();

    priceRepository = {
      findLatestByInstrument: jest.fn(),
    } as unknown as jest.Mocked<PriceRepository>;

    handler = new GenerateAllocationOrdersHandler(
      submissionRepository,
      portfolioDetailRepository,
      idGenerator,
      fnzOrderPort,
      movementRepository,
      priceRepository,
    );
  });

  const makeCommand = (overrides?: Partial<GenerateAllocationOrdersCommand>) =>
    new GenerateAllocationOrdersCommand(
      overrides?.accountId ?? 'ACC-001',
      overrides?.depositAmount ?? new Decimal(10000),
      overrides?.currency ?? 'SGD',
      overrides?.fundingRequestId ?? 'FUND-001',
      overrides?.createdBy ?? 'admin',
      overrides?.createdIp ?? '127.0.0.1',
    );

  it('should return early when no portfolio found', async () => {
    submissionRepository.findByAccountId.mockResolvedValue(null);

    const result = await handler.execute(makeCommand());

    expect(result).toBeInstanceOf(GenerateAllocationOrdersResult);
    expect(result.ordersGenerated).toBe(0);
    expect(result.message).toContain('No portfolio');
  });

  it('should return early for duplicate funding request (idempotency)', async () => {
    submissionRepository.findByAccountId.mockResolvedValue({
      portfolioId: 'PORT-001',
    } as any);
    movementRepository.findByAccount.mockResolvedValue([
      { relDocNo: 'FUND-001', transCode: 'BUY' } as any,
    ]);

    const result = await handler.execute(makeCommand());

    expect(result.ordersGenerated).toBe(0);
    expect(result.message).toContain('already generated');
  });

  it('should return early when no active allocation lines', async () => {
    submissionRepository.findByAccountId.mockResolvedValue({
      portfolioId: 'PORT-001',
    } as any);
    movementRepository.findByAccount.mockResolvedValue([]);
    portfolioDetailRepository.findByPortfolioId.mockResolvedValue([]);

    const result = await handler.execute(makeCommand());

    expect(result.ordersGenerated).toBe(0);
    expect(result.message).toContain('No active allocation');
  });

  it('should generate orders for active allocation lines', async () => {
    submissionRepository.findByAccountId.mockResolvedValue({
      portfolioId: 'PORT-001',
    } as any);
    movementRepository.findByAccount.mockResolvedValue([]);
    portfolioDetailRepository.findByPortfolioId.mockResolvedValue([
      {
        instrumentId: 'INST-001',
        name: 'Fund A',
        weightage: new Decimal(0.6),
      } as any,
      {
        instrumentId: 'INST-002',
        name: 'Fund B',
        weightage: new Decimal(0.4),
      } as any,
    ]);

    priceRepository.findLatestByInstrument
      .mockResolvedValueOnce({ closingPrice: new Decimal(100) } as any)
      .mockResolvedValueOnce({ closingPrice: new Decimal(50) } as any);

    let movementIdx = 0;
    idGenerator.generate.mockImplementation(async () => `MOV-${++movementIdx}`);
    movementRepository.create.mockImplementation(async (data: any) => ({
      ...data,
      id: data.id,
      instrumentId: data.instrumentId,
      quantity: data.quantity,
      fPrice: data.fPrice,
      fAmount: data.fAmount,
    }));

    fnzOrderPort.submitOrders.mockResolvedValue([
      { orderId: 'MOV-1', externalRefCode: 'FNZ-001', status: 'ACCEPTED' },
      { orderId: 'MOV-2', externalRefCode: 'FNZ-002', status: 'ACCEPTED' },
    ]);

    const result = await handler.execute(makeCommand());

    expect(result.ordersGenerated).toBe(2);
    expect(result.orders).toHaveLength(2);
    expect(movementRepository.create).toHaveBeenCalledTimes(2);
    expect(fnzOrderPort.submitOrders).toHaveBeenCalledWith(
      expect.arrayContaining([
        expect.objectContaining({ side: 'BUY', accountId: 'ACC-001' }),
      ]),
    );
  });

  it('should skip instruments with no price', async () => {
    submissionRepository.findByAccountId.mockResolvedValue({
      portfolioId: 'PORT-001',
    } as any);
    movementRepository.findByAccount.mockResolvedValue([]);
    portfolioDetailRepository.findByPortfolioId.mockResolvedValue([
      {
        instrumentId: 'INST-001',
        weightage: new Decimal(1),
      } as any,
    ]);

    priceRepository.findLatestByInstrument.mockResolvedValue(null);

    const result = await handler.execute(makeCommand());

    expect(result.ordersGenerated).toBe(0);
    expect(movementRepository.create).not.toHaveBeenCalled();
  });

  it('should handle FNZ rejection for individual orders', async () => {
    submissionRepository.findByAccountId.mockResolvedValue({
      portfolioId: 'PORT-001',
    } as any);
    movementRepository.findByAccount.mockResolvedValue([]);
    portfolioDetailRepository.findByPortfolioId.mockResolvedValue([
      {
        instrumentId: 'INST-001',
        name: 'Fund A',
        weightage: new Decimal(1),
      } as any,
    ]);

    priceRepository.findLatestByInstrument.mockResolvedValue({
      closingPrice: new Decimal(100),
    } as any);

    idGenerator.generate.mockResolvedValue('MOV-001');
    movementRepository.create.mockResolvedValue({
      id: 'MOV-001',
      instrumentId: 'INST-001',
      quantity: new Decimal(100),
      fPrice: new Decimal(100),
      fAmount: new Decimal(10000),
    } as any);

    fnzOrderPort.submitOrders.mockResolvedValue([
      {
        orderId: 'MOV-001',
        externalRefCode: '',
        status: 'REJECTED',
        message: 'Market closed',
      },
    ]);

    const result = await handler.execute(makeCommand());

    expect(result.ordersGenerated).toBe(1);
    expect(movementRepository.updateStatus).toHaveBeenCalledWith(
      'MOV-001',
      OrderStatus.REJECTED,
      'admin',
      '127.0.0.1',
    );
  });
});
