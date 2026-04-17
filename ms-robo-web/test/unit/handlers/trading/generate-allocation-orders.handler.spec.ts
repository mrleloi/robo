import Decimal from 'decimal.js';
import { GenerateAllocationOrdersHandler } from '@core/application/trading/commands/generate-allocation-orders/generate-allocation-orders.handler';
import { GenerateAllocationOrdersCommand } from '@core/application/trading/commands/generate-allocation-orders/generate-allocation-orders.command';
import { OrderStatus } from '@persistence/entities/enums/holdings.enum';

describe('GenerateAllocationOrdersHandler', () => {
  let handler: GenerateAllocationOrdersHandler;
  let submissionRepository: Record<string, jest.Mock>;
  let portfolioDetailRepository: Record<string, jest.Mock>;
  let idGenerator: Record<string, jest.Mock>;
  let fnzOrderPort: Record<string, jest.Mock>;
  let movementRepository: Record<string, jest.Mock>;
  let priceRepository: Record<string, jest.Mock>;
  let instrumentRepository: Record<string, jest.Mock>;
  let currencyRateRepository: Record<string, jest.Mock>;

  beforeEach(() => {
    submissionRepository = {
      findByAccountId: jest.fn(),
    };
    portfolioDetailRepository = {
      findByPortfolioId: jest.fn(),
    };
    idGenerator = {
      generate: jest.fn(),
      generateBatch: jest.fn(),
    };
    fnzOrderPort = {
      submitOrders: jest.fn(),
    };
    movementRepository = {
      findByAccount: jest.fn().mockResolvedValue([]),
      create: jest.fn().mockImplementation((data) => Promise.resolve(data)),
      update: jest
        .fn()
        .mockImplementation((id, data) => Promise.resolve({ id, ...data })),
      updateStatus: jest
        .fn()
        .mockImplementation((id, status) =>
          Promise.resolve({ id, transStatus: status }),
        ),
    };
    priceRepository = {
      findLatestByInstrument: jest.fn(),
    };
    instrumentRepository = {
      findById: jest.fn().mockResolvedValue(null),
    };
    currencyRateRepository = {
      findLatestByPair: jest.fn().mockResolvedValue(null),
    };

    handler = new GenerateAllocationOrdersHandler(
      submissionRepository as any,
      portfolioDetailRepository as any,
      idGenerator as any,
      fnzOrderPort as any,
      movementRepository as any,
      priceRepository as any,
      instrumentRepository as any,
      currencyRateRepository as any,
    );
  });

  /**
   * Helper: set up the standard 3-allocation portfolio.
   * All instruments use SGD (same as deposit currency) — no FX conversion.
   */
  function setupHappyPath() {
    submissionRepository.findByAccountId.mockResolvedValue({
      id: 'SUB-001',
      accountId: 'ACC-001',
      portfolioId: 'PF-001',
    });

    portfolioDetailRepository.findByPortfolioId.mockResolvedValue([
      {
        instrumentId: 'INS-001',
        weightage: new Decimal('0.5'),
        name: 'US Equities',
      },
      {
        instrumentId: 'INS-002',
        weightage: new Decimal('0.3'),
        name: 'Bonds',
      },
      {
        instrumentId: 'INS-003',
        weightage: new Decimal('0.2'),
        name: 'REITs',
      },
    ]);

    priceRepository.findLatestByInstrument.mockImplementation(
      (instrumentId: string) => {
        const prices: Record<string, any> = {
          'INS-001': {
            instrumentId: 'INS-001',
            closingPrice: new Decimal(100),
          },
          'INS-002': {
            instrumentId: 'INS-002',
            closingPrice: new Decimal(50),
          },
          'INS-003': {
            instrumentId: 'INS-003',
            closingPrice: new Decimal(25),
          },
        };
        return Promise.resolve(prices[instrumentId] ?? null);
      },
    );

    // Same currency as deposit (SGD) — no FX conversion needed
    instrumentRepository.findById.mockImplementation((id: string) =>
      Promise.resolve({ id, currency: 'SGD' }),
    );

    let callCount = 0;
    idGenerator.generate.mockImplementation(() => {
      callCount++;
      return Promise.resolve(`MOV-00${callCount}`);
    });

    fnzOrderPort.submitOrders.mockImplementation((orders: any[]) =>
      Promise.resolve(
        orders.map((o: any) => ({
          orderId: o.orderId,
          externalRefCode: `FNZ-${o.orderId}`,
          status: 'ACCEPTED',
        })),
      ),
    );
  }

  function makeCommand(overrides?: Partial<GenerateAllocationOrdersCommand>) {
    return new GenerateAllocationOrdersCommand(
      overrides?.accountId ?? 'ACC-001',
      overrides?.depositAmount ?? new Decimal(10000),
      overrides?.currency ?? 'SGD',
      overrides?.fundingRequestId ?? 'FR-001',
      overrides?.createdBy ?? 'admin-1',
      overrides?.createdIp ?? undefined,
    );
  }

  describe('execute', () => {
    it('should generate correct BUY orders for a 3-allocation portfolio', async () => {
      setupHappyPath();

      const result = await handler.execute(makeCommand());

      // 3 instruments → 3 BUY movements
      expect(result.ordersGenerated).toBe(3);
      expect(result.orders).toHaveLength(3);

      // Verify quantities:
      // INS-001: floor(10000 * 0.5 / 100) = 50
      // INS-002: floor(10000 * 0.3 / 50)  = 60
      // INS-003: floor(10000 * 0.2 / 25)  = 80
      expect(movementRepository.create).toHaveBeenCalledTimes(3);

      const calls = movementRepository.create.mock.calls;
      expect(calls[0][0]).toMatchObject({
        instrumentId: 'INS-001',
        transCode: 'BUY',
        quantity: new Decimal(50),
      });
      expect(calls[1][0]).toMatchObject({
        instrumentId: 'INS-002',
        transCode: 'BUY',
        quantity: new Decimal(60),
      });
      expect(calls[2][0]).toMatchObject({
        instrumentId: 'INS-003',
        transCode: 'BUY',
        quantity: new Decimal(80),
      });

      // FNZ submissions made
      expect(fnzOrderPort.submitOrders).toHaveBeenCalledTimes(1);
      expect(fnzOrderPort.submitOrders.mock.calls[0][0]).toHaveLength(3);

      // Movements updated with FNZ external ref codes
      expect(movementRepository.update).toHaveBeenCalledTimes(3);
      for (const updateCall of movementRepository.update.mock.calls) {
        expect(updateCall[1]).toHaveProperty('eTransCode');
        expect(updateCall[1].eTransCode).toMatch(/^FNZ-/);
      }
    });

    it('should return 0 orders when no portfolio is linked', async () => {
      submissionRepository.findByAccountId.mockResolvedValue(null);

      const result = await handler.execute(makeCommand());

      expect(result.ordersGenerated).toBe(0);
      expect(result.orders).toHaveLength(0);
      expect(movementRepository.create).not.toHaveBeenCalled();
    });

    it('should return 0 orders when submission has no portfolioId', async () => {
      submissionRepository.findByAccountId.mockResolvedValue({
        id: 'SUB-001',
        accountId: 'ACC-001',
        portfolioId: null,
      });

      const result = await handler.execute(makeCommand());

      expect(result.ordersGenerated).toBe(0);
      expect(result.orders).toHaveLength(0);
      expect(
        portfolioDetailRepository.findByPortfolioId,
      ).not.toHaveBeenCalled();
    });

    it('should return 0 orders when duplicate BUY movements already exist (idempotency)', async () => {
      submissionRepository.findByAccountId.mockResolvedValue({
        id: 'SUB-001',
        accountId: 'ACC-001',
        portfolioId: 'PF-001',
      });

      movementRepository.findByAccount.mockResolvedValue([
        {
          id: 'MOV-EXISTING',
          relDocNo: 'FR-001',
          transCode: 'BUY',
        },
      ]);

      const result = await handler.execute(makeCommand());

      expect(result.ordersGenerated).toBe(0);
      expect(result.orders).toHaveLength(0);
      expect(movementRepository.create).not.toHaveBeenCalled();
    });

    it('should return 0 orders when all allocations have zero weightage or null instrumentId', async () => {
      submissionRepository.findByAccountId.mockResolvedValue({
        id: 'SUB-001',
        accountId: 'ACC-001',
        portfolioId: 'PF-001',
      });

      portfolioDetailRepository.findByPortfolioId.mockResolvedValue([
        {
          instrumentId: null,
          weightage: new Decimal('0.5'),
          name: 'Unassigned',
        },
        {
          instrumentId: 'INS-002',
          weightage: new Decimal(0),
          name: 'Zero Weight',
        },
        {
          instrumentId: 'INS-003',
          weightage: null,
          name: 'Null Weight',
        },
      ]);

      const result = await handler.execute(makeCommand());

      expect(result.ordersGenerated).toBe(0);
      expect(result.orders).toHaveLength(0);
    });

    it('should skip instruments when price is not available', async () => {
      submissionRepository.findByAccountId.mockResolvedValue({
        id: 'SUB-001',
        accountId: 'ACC-001',
        portfolioId: 'PF-001',
      });

      portfolioDetailRepository.findByPortfolioId.mockResolvedValue([
        {
          instrumentId: 'INS-001',
          weightage: new Decimal('0.5'),
          name: 'US Equities',
        },
        {
          instrumentId: 'INS-002',
          weightage: new Decimal('0.5'),
          name: 'Bonds',
        },
      ]);

      priceRepository.findLatestByInstrument
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce({
          instrumentId: 'INS-002',
          closingPrice: new Decimal(50),
        });

      idGenerator.generate.mockResolvedValue('MOV-001');
      fnzOrderPort.submitOrders.mockResolvedValue([
        {
          orderId: 'MOV-001',
          externalRefCode: 'FNZ-001',
          status: 'ACCEPTED',
        },
      ]);

      const result = await handler.execute(makeCommand());

      // Only INS-002 should produce an order
      expect(result.ordersGenerated).toBe(1);
      expect(movementRepository.create).toHaveBeenCalledTimes(1);
      expect(movementRepository.create.mock.calls[0][0]).toMatchObject({
        instrumentId: 'INS-002',
      });
    });

    it('should skip instruments with zero closing price', async () => {
      submissionRepository.findByAccountId.mockResolvedValue({
        id: 'SUB-001',
        accountId: 'ACC-001',
        portfolioId: 'PF-001',
      });

      portfolioDetailRepository.findByPortfolioId.mockResolvedValue([
        {
          instrumentId: 'INS-001',
          weightage: new Decimal('1'),
          name: 'US Equities',
        },
      ]);

      priceRepository.findLatestByInstrument.mockResolvedValue({
        instrumentId: 'INS-001',
        closingPrice: new Decimal(0),
      });

      const result = await handler.execute(makeCommand());

      expect(result.ordersGenerated).toBe(0);
      expect(movementRepository.create).not.toHaveBeenCalled();
    });

    it('should skip when calculated quantity rounds to zero', async () => {
      submissionRepository.findByAccountId.mockResolvedValue({
        id: 'SUB-001',
        accountId: 'ACC-001',
        portfolioId: 'PF-001',
      });

      portfolioDetailRepository.findByPortfolioId.mockResolvedValue([
        {
          instrumentId: 'INS-001',
          weightage: new Decimal('0.01'),
          name: 'Tiny Allocation',
        },
      ]);

      // Deposit $100, 1% allocation = $1, price $500 → qty 0
      priceRepository.findLatestByInstrument.mockResolvedValue({
        instrumentId: 'INS-001',
        closingPrice: new Decimal(500),
      });

      const command = makeCommand({
        depositAmount: new Decimal(100),
      });
      const result = await handler.execute(command);

      expect(result.ordersGenerated).toBe(0);
      expect(movementRepository.create).not.toHaveBeenCalled();
    });

    it('should mark rejected orders with REJECTED status when FNZ rejects', async () => {
      submissionRepository.findByAccountId.mockResolvedValue({
        id: 'SUB-001',
        accountId: 'ACC-001',
        portfolioId: 'PF-001',
      });

      portfolioDetailRepository.findByPortfolioId.mockResolvedValue([
        {
          instrumentId: 'INS-001',
          weightage: new Decimal('0.5'),
          name: 'US Equities',
        },
        {
          instrumentId: 'INS-002',
          weightage: new Decimal('0.5'),
          name: 'Bonds',
        },
      ]);

      priceRepository.findLatestByInstrument
        .mockResolvedValueOnce({
          instrumentId: 'INS-001',
          closingPrice: new Decimal(100),
        })
        .mockResolvedValueOnce({
          instrumentId: 'INS-002',
          closingPrice: new Decimal(50),
        });

      idGenerator.generate
        .mockResolvedValueOnce('MOV-001')
        .mockResolvedValueOnce('MOV-002');

      fnzOrderPort.submitOrders.mockResolvedValue([
        {
          orderId: 'MOV-001',
          externalRefCode: 'FNZ-ABC',
          status: 'ACCEPTED',
        },
        {
          orderId: 'MOV-002',
          externalRefCode: null,
          status: 'REJECTED',
          message: 'Compliance check failed',
        },
      ]);

      const result = await handler.execute(makeCommand());

      expect(result.ordersGenerated).toBe(2);

      // Accepted order gets eTransCode update
      expect(movementRepository.update).toHaveBeenCalledWith('MOV-001', {
        eTransCode: 'FNZ-ABC',
      });

      // Rejected order gets REJECTED status
      expect(movementRepository.updateStatus).toHaveBeenCalledWith(
        'MOV-002',
        OrderStatus.REJECTED,
        'admin-1',
        undefined,
      );
    });

    it('should return 0 orders when every instrument has no price', async () => {
      submissionRepository.findByAccountId.mockResolvedValue({
        id: 'SUB-001',
        accountId: 'ACC-001',
        portfolioId: 'PF-001',
      });

      portfolioDetailRepository.findByPortfolioId.mockResolvedValue([
        {
          instrumentId: 'INS-001',
          weightage: new Decimal('0.5'),
          name: 'US Equities',
        },
        {
          instrumentId: 'INS-002',
          weightage: new Decimal('0.3'),
          name: 'Bonds',
        },
        {
          instrumentId: 'INS-003',
          weightage: new Decimal('0.2'),
          name: 'REITs',
        },
      ]);

      priceRepository.findLatestByInstrument.mockResolvedValue(null);

      const result = await handler.execute(makeCommand());

      expect(result.ordersGenerated).toBe(0);
      expect(result.orders).toHaveLength(0);
      expect(result.message).toContain('No orders generated');
      expect(movementRepository.create).not.toHaveBeenCalled();
      expect(fnzOrderPort.submitOrders).not.toHaveBeenCalled();
    });

    it('should convert allocation amount when instrument currency differs from deposit currency', async () => {
      submissionRepository.findByAccountId.mockResolvedValue({
        id: 'SUB-001',
        accountId: 'ACC-001',
        portfolioId: 'PF-001',
      });

      portfolioDetailRepository.findByPortfolioId.mockResolvedValue([
        {
          instrumentId: 'INS-001',
          weightage: new Decimal('0.5'),
          name: 'US Equities',
        },
      ]);

      priceRepository.findLatestByInstrument.mockResolvedValue({
        instrumentId: 'INS-001',
        closingPrice: new Decimal(100),
      });

      // Instrument trades in USD, deposit is SGD
      instrumentRepository.findById.mockResolvedValue({
        id: 'INS-001',
        currency: 'USD',
      });

      // SGD→USD sellRate = 0.74
      currencyRateRepository.findLatestByPair.mockResolvedValue({
        fromCurrency: 'SGD',
        toCurrency: 'USD',
        sellRate: new Decimal('0.74'),
        buyRate: new Decimal('0.76'),
        avgRate: new Decimal('0.75'),
      });

      idGenerator.generate.mockResolvedValue('MOV-001');
      fnzOrderPort.submitOrders.mockResolvedValue([
        {
          orderId: 'MOV-001',
          externalRefCode: 'FNZ-001',
          status: 'ACCEPTED',
        },
      ]);

      // Deposit 10000 SGD, 50% allocation → 5000 SGD
      // 5000 * 0.74 = 3700 USD → floor(3700 / 100) = 37 units
      const result = await handler.execute(makeCommand());

      expect(result.ordersGenerated).toBe(1);

      const movCreate = movementRepository.create.mock.calls[0][0];
      expect(movCreate.quantity).toEqual(new Decimal(37));
      expect(movCreate.fCurrency).toBe('USD');
      expect(movCreate.bCurrency).toBe('SGD');
      expect(movCreate.fbCurrRate).toEqual(new Decimal('0.74'));
      expect(movCreate.fPrice).toEqual(new Decimal(100));
      // fAmount = 37 * 100 = 3700
      expect(movCreate.fAmount).toEqual(new Decimal(3700));
      // bPrice = 100 / 0.74 = ~135.1351351...
      expect(movCreate.bPrice.toFixed(7)).toBe(
        new Decimal(100).div(new Decimal('0.74')).toFixed(7),
      );
      // bAmount = 3700 / 0.74 = 5000
      expect(movCreate.bAmount).toEqual(
        new Decimal(3700).div(new Decimal('0.74')),
      );

      // FNZ submission should use instrument currency (USD)
      const submission = fnzOrderPort.submitOrders.mock.calls[0][0][0];
      expect(submission.currency).toBe('USD');

      // FX rate lookup should use deposit→instrument direction
      expect(currencyRateRepository.findLatestByPair).toHaveBeenCalledWith(
        'SGD',
        'USD',
      );
    });

    it('should skip instrument when FX rate is not available for cross-currency', async () => {
      submissionRepository.findByAccountId.mockResolvedValue({
        id: 'SUB-001',
        accountId: 'ACC-001',
        portfolioId: 'PF-001',
      });

      portfolioDetailRepository.findByPortfolioId.mockResolvedValue([
        {
          instrumentId: 'INS-001',
          weightage: new Decimal('0.5'),
          name: 'US Equities',
        },
        {
          instrumentId: 'INS-002',
          weightage: new Decimal('0.5'),
          name: 'EU Bonds',
        },
      ]);

      priceRepository.findLatestByInstrument.mockImplementation(
        (instrumentId: string) => {
          const prices: Record<string, any> = {
            'INS-001': {
              instrumentId: 'INS-001',
              closingPrice: new Decimal(100),
            },
            'INS-002': {
              instrumentId: 'INS-002',
              closingPrice: new Decimal(50),
            },
          };
          return Promise.resolve(prices[instrumentId] ?? null);
        },
      );

      // INS-001 trades in USD, INS-002 trades in EUR
      instrumentRepository.findById.mockImplementation((id: string) => {
        const instruments: Record<string, any> = {
          'INS-001': { id: 'INS-001', currency: 'USD' },
          'INS-002': { id: 'INS-002', currency: 'EUR' },
        };
        return Promise.resolve(instruments[id] ?? null);
      });

      // Only SGD→USD rate available, no SGD→EUR
      currencyRateRepository.findLatestByPair.mockImplementation(
        (from: string, to: string) => {
          if (from === 'SGD' && to === 'USD') {
            return Promise.resolve({
              fromCurrency: 'SGD',
              toCurrency: 'USD',
              sellRate: new Decimal('0.74'),
              buyRate: new Decimal('0.76'),
            });
          }
          return Promise.resolve(null);
        },
      );

      idGenerator.generate.mockResolvedValue('MOV-001');
      fnzOrderPort.submitOrders.mockResolvedValue([
        {
          orderId: 'MOV-001',
          externalRefCode: 'FNZ-001',
          status: 'ACCEPTED',
        },
      ]);

      const result = await handler.execute(makeCommand());

      // Only INS-001 (USD) should produce an order; INS-002 (EUR) skipped
      expect(result.ordersGenerated).toBe(1);
      expect(movementRepository.create).toHaveBeenCalledTimes(1);
      expect(movementRepository.create.mock.calls[0][0]).toMatchObject({
        instrumentId: 'INS-001',
        fCurrency: 'USD',
      });
    });
  });
});
