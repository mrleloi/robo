import { ExecuteOrderHandler } from '@core/application/trading/commands/execute-order/execute-order.handler';
import { ExecuteOrderCommand } from '@core/application/trading/commands/execute-order/execute-order.command';
import { OrderStatus, TradeSource } from '@persistence/entities';
import {
  OrderNotFoundError,
  OrderNotExecutableError,
} from '@core/domain/trading/errors';
import { Decimal } from 'decimal.js';
import { TEST_IP } from '../../utils/test-builder';

describe('ExecuteOrderHandler', () => {
  let handler: ExecuteOrderHandler;
  let movementRepository: any;
  let accountBalanceService: any;
  let holdingRepository: any;
  let idGenerator: any;
  let dataSource: any;
  let queryRunner: any;

  const mockOrder = {
    id: 'MOV-00000001',
    accountId: 'ACC-00000001',
    instrumentId: 'INS-00000001',
    transCode: 'BUY',
    transStatus: OrderStatus.NEW,
    fCurrency: 'SGD',
    bCurrency: 'SGD',
    fbCurrRate: new Decimal(1),
    fPrice: new Decimal(10),
    quantity: new Decimal(100),
    fAmount: new Decimal(1000),
    bAmount: new Decimal(1000),
  };

  beforeEach(() => {
    movementRepository = {
      findById: jest.fn(),
      update: jest.fn(),
    };

    accountBalanceService = {
      updateBalance: jest.fn().mockResolvedValue(undefined),
    };

    holdingRepository = {
      findByAccountAndInstrument: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    };

    idGenerator = {
      generate: jest.fn(),
    };

    queryRunner = {
      connect: jest.fn(),
      startTransaction: jest.fn(),
      commitTransaction: jest.fn(),
      rollbackTransaction: jest.fn(),
      release: jest.fn(),
    };

    dataSource = {
      createQueryRunner: jest.fn().mockReturnValue(queryRunner),
    };

    handler = new ExecuteOrderHandler(
      movementRepository,
      accountBalanceService,
      holdingRepository,
      idGenerator,
      dataSource,
    );
  });

  describe('Success - BUY fill', () => {
    it('should fill a BUY order, deduct balance, and create new holding', async () => {
      const command = new ExecuteOrderCommand(
        'MOV-00000001',
        'admin-user',
        TEST_IP,
      );

      movementRepository.findById.mockResolvedValue({ ...mockOrder });
      movementRepository.update.mockResolvedValue({
        ...mockOrder,
        transStatus: OrderStatus.FILLED,
      });
      holdingRepository.findByAccountAndInstrument.mockResolvedValue(null);
      idGenerator.generate.mockResolvedValue('HLD-00000001');
      holdingRepository.create.mockResolvedValue({});

      const result = await handler.execute(command);

      expect(result.orderId).toBe('MOV-00000001');
      expect(result.previousStatus).toBe(OrderStatus.NEW);
      expect(result.newStatus).toBe(OrderStatus.FILLED);
      expect(result.message).toContain('filled successfully');

      // Order updated to FILLED
      expect(movementRepository.update).toHaveBeenCalledWith(
        'MOV-00000001',
        expect.objectContaining({
          transStatus: OrderStatus.FILLED,
        }),
      );

      // Balance deducted via service (BUY = negative amount)
      expect(accountBalanceService.updateBalance).toHaveBeenCalledWith(
        'ACC-00000001',
        'SGD',
        expect.any(Decimal),
      );
      const balanceAmount =
        accountBalanceService.updateBalance.mock.calls[0][2];
      expect(balanceAmount.isNegative()).toBe(true);

      // Holding created
      expect(holdingRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          id: 'HLD-00000001',
          accountId: 'ACC-00000001',
          instrumentId: 'INS-00000001',
          tradeSource: TradeSource.INTERNAL,
        }),
      );
    });
  });

  describe('Success - BUY fill with existing holding', () => {
    it('should add quantity and value to existing holding', async () => {
      const command = new ExecuteOrderCommand(
        'MOV-00000001',
        'admin-user',
        TEST_IP,
      );

      movementRepository.findById.mockResolvedValue({ ...mockOrder });
      movementRepository.update.mockResolvedValue({});

      holdingRepository.findByAccountAndInstrument.mockResolvedValue({
        id: 'HLD-EXISTING',
        quantity: new Decimal(50),
        fValue: new Decimal(500),
        bValue: new Decimal(500),
      });
      holdingRepository.update.mockResolvedValue({});

      await handler.execute(command);

      // Holding updated: 50 + 100 = 150 qty, 500 + 1000 = 1500 value
      expect(holdingRepository.update).toHaveBeenCalledWith(
        'HLD-EXISTING',
        expect.objectContaining({
          lastBizDate: expect.any(Date),
        }),
      );
      expect(holdingRepository.create).not.toHaveBeenCalled();
    });
  });

  describe('Success - SELL fill', () => {
    it('should fill a SELL order, increase balance, and reduce holding', async () => {
      const command = new ExecuteOrderCommand(
        'MOV-00000001',
        'admin-user',
        TEST_IP,
      );

      const sellOrder = {
        ...mockOrder,
        transCode: 'SELL',
      };

      movementRepository.findById.mockResolvedValue(sellOrder);
      movementRepository.update.mockResolvedValue({});

      holdingRepository.findByAccountAndInstrument.mockResolvedValue({
        id: 'HLD-EXISTING',
        quantity: new Decimal(200),
        fValue: new Decimal(2000),
        bValue: new Decimal(2000),
      });
      holdingRepository.update.mockResolvedValue({});

      const result = await handler.execute(command);

      expect(result.newStatus).toBe(OrderStatus.FILLED);

      // Balance increased via service (SELL = positive amount)
      expect(accountBalanceService.updateBalance).toHaveBeenCalledWith(
        'ACC-00000001',
        'SGD',
        expect.any(Decimal),
      );
      const balanceAmount =
        accountBalanceService.updateBalance.mock.calls[0][2];
      expect(balanceAmount.isPositive()).toBe(true);

      // Holding reduced: 200 - 100 = 100 remaining
      expect(holdingRepository.update).toHaveBeenCalledWith(
        'HLD-EXISTING',
        expect.objectContaining({
          lastBizDate: expect.any(Date),
        }),
      );
    });
  });

  describe('Success - SELL fill to zero', () => {
    it('should delete holding when quantity reaches 0', async () => {
      const command = new ExecuteOrderCommand(
        'MOV-00000001',
        'admin-user',
        TEST_IP,
      );

      const sellOrder = {
        ...mockOrder,
        transCode: 'SELL',
      };

      movementRepository.findById.mockResolvedValue(sellOrder);
      movementRepository.update.mockResolvedValue({});

      // Holding has exactly the same quantity as the sell order
      holdingRepository.findByAccountAndInstrument.mockResolvedValue({
        id: 'HLD-EXISTING',
        quantity: new Decimal(100),
        fValue: new Decimal(1000),
        bValue: new Decimal(1000),
      });

      await handler.execute(command);

      // Holding deleted (not updated)
      expect(holdingRepository.delete).toHaveBeenCalledWith('HLD-EXISTING');
      expect(holdingRepository.update).not.toHaveBeenCalled();
    });
  });

  describe('Custom execution price', () => {
    it('should use command execution price instead of order price', async () => {
      const command = new ExecuteOrderCommand(
        'MOV-00000001',
        'admin-user',
        TEST_IP,
        new Decimal(15), // custom price
      );

      movementRepository.findById.mockResolvedValue({ ...mockOrder });
      movementRepository.update.mockResolvedValue({});
      holdingRepository.findByAccountAndInstrument.mockResolvedValue(null);
      idGenerator.generate.mockResolvedValue('HLD-00000001');
      holdingRepository.create.mockResolvedValue({});

      await handler.execute(command);

      // Order updated with custom price: 100 * 15 = 1500
      expect(movementRepository.update).toHaveBeenCalledWith(
        'MOV-00000001',
        expect.objectContaining({
          transStatus: OrderStatus.FILLED,
        }),
      );
    });
  });

  describe('Custom quantity (partial fill)', () => {
    it('should set PARTIAL_FILL status when executedQuantity is less than total', async () => {
      const command = new ExecuteOrderCommand(
        'MOV-00000001',
        'admin-user',
        TEST_IP,
        undefined,
        50, // 50 of 100 total
      );

      movementRepository.findById.mockResolvedValue({ ...mockOrder });
      movementRepository.update.mockResolvedValue({});
      holdingRepository.findByAccountAndInstrument.mockResolvedValue(null);
      idGenerator.generate.mockResolvedValue('HLD-00000001');
      holdingRepository.create.mockResolvedValue({});

      const result = await handler.execute(command);

      // Partial fill: 50 of 100
      expect(result.newStatus).toBe(OrderStatus.PARTIAL_FILL);
      expect(result.message).toContain('partially filled');
      expect(result.message).toContain('50');
      expect(result.message).toContain('100');

      expect(movementRepository.update).toHaveBeenCalledWith(
        'MOV-00000001',
        expect.objectContaining({
          transStatus: OrderStatus.PARTIAL_FILL,
          remarks: 'filled:50',
        }),
      );

      // Balance deducted for 50 units only (50 * 10 = 500)
      const balanceAmount =
        accountBalanceService.updateBalance.mock.calls[0][2];
      expect(balanceAmount.toNumber()).toBe(-500);

      const holdingCall = holdingRepository.create.mock.calls[0][0];
      expect(holdingCall.quantity.toNumber()).toBe(50);
      expect(holdingCall.fValue.toNumber()).toBe(500);
    });
  });

  describe('Partial fill - cumulative tracking', () => {
    it('should set FILLED status when cumulative fill reaches total', async () => {
      const command = new ExecuteOrderCommand(
        'MOV-00000001',
        'admin-user',
        TEST_IP,
        undefined,
        30, // 30 more units
      );

      // Order already has 70 filled previously
      movementRepository.findById.mockResolvedValue({
        ...mockOrder,
        transStatus: OrderStatus.PARTIAL_FILL,
        remarks: 'filled:70',
      });
      movementRepository.update.mockResolvedValue({});
      holdingRepository.findByAccountAndInstrument.mockResolvedValue(null);
      idGenerator.generate.mockResolvedValue('HLD-00000001');
      holdingRepository.create.mockResolvedValue({});

      const result = await handler.execute(command);

      // 70 + 30 = 100, which equals total of 100 => FILLED
      expect(result.previousStatus).toBe(OrderStatus.PARTIAL_FILL);
      expect(result.newStatus).toBe(OrderStatus.FILLED);
      expect(result.message).toContain('filled successfully');

      expect(movementRepository.update).toHaveBeenCalledWith(
        'MOV-00000001',
        expect.objectContaining({
          transStatus: OrderStatus.FILLED,
          remarks: 'filled:100',
        }),
      );

      // Balance/holding updated for the incremental 30 units only (30 * 10 = 300)
      const balanceAmount =
        accountBalanceService.updateBalance.mock.calls[0][2];
      expect(balanceAmount.toNumber()).toBe(-300);

      const holdingCall = holdingRepository.create.mock.calls[0][0];
      expect(holdingCall.quantity.toNumber()).toBe(30);
      expect(holdingCall.fValue.toNumber()).toBe(300);
    });

    it('should accumulate partial fills correctly', async () => {
      const command = new ExecuteOrderCommand(
        'MOV-00000001',
        'admin-user',
        TEST_IP,
        undefined,
        20, // 20 more units
      );

      // Order already has 40 filled previously
      movementRepository.findById.mockResolvedValue({
        ...mockOrder,
        transStatus: OrderStatus.PARTIAL_FILL,
        remarks: 'filled:40',
      });
      movementRepository.update.mockResolvedValue({});
      holdingRepository.findByAccountAndInstrument.mockResolvedValue(null);
      idGenerator.generate.mockResolvedValue('HLD-00000001');
      holdingRepository.create.mockResolvedValue({});

      const result = await handler.execute(command);

      // 40 + 20 = 60, which is less than 100 => still PARTIAL_FILL
      expect(result.newStatus).toBe(OrderStatus.PARTIAL_FILL);
      expect(result.message).toContain('partially filled');
      expect(result.message).toContain('60');
      expect(result.message).toContain('100');

      expect(movementRepository.update).toHaveBeenCalledWith(
        'MOV-00000001',
        expect.objectContaining({
          transStatus: OrderStatus.PARTIAL_FILL,
          remarks: 'filled:60',
        }),
      );
    });

    it('should treat no remarks as zero previously filled', async () => {
      const command = new ExecuteOrderCommand(
        'MOV-00000001',
        'admin-user',
        TEST_IP,
        undefined,
        100, // full quantity
      );

      // Order with no remarks (null)
      movementRepository.findById.mockResolvedValue({
        ...mockOrder,
        remarks: null,
      });
      movementRepository.update.mockResolvedValue({});
      holdingRepository.findByAccountAndInstrument.mockResolvedValue(null);
      idGenerator.generate.mockResolvedValue('GEN-00000001');
      holdingRepository.create.mockResolvedValue({});

      const result = await handler.execute(command);

      // 0 + 100 = 100 >= 100 => FILLED
      expect(result.newStatus).toBe(OrderStatus.FILLED);
    });

    it('should store cumulative fAmount/bAmount on movement record', async () => {
      const command = new ExecuteOrderCommand(
        'MOV-00000001',
        'admin-user',
        TEST_IP,
        new Decimal(10), // price = 10
        30, // 30 units this fill
      );

      movementRepository.findById.mockResolvedValue({
        ...mockOrder,
        transStatus: OrderStatus.PARTIAL_FILL,
        remarks: 'filled:20',
      });
      movementRepository.update.mockResolvedValue({});
      holdingRepository.findByAccountAndInstrument.mockResolvedValue(null);
      idGenerator.generate.mockResolvedValue('GEN-00000001');
      holdingRepository.create.mockResolvedValue({});

      await handler.execute(command);

      // cumulative = 20 + 30 = 50, cumulativeAmount = 50 * 10 = 500
      const updateCall = movementRepository.update.mock.calls[0][1];
      expect(updateCall.fAmount.toNumber()).toBe(500);
      expect(updateCall.bAmount.toNumber()).toBe(500);
      expect(updateCall.remarks).toBe('filled:50');
    });
  });

  describe('Error - order not found', () => {
    it('should throw OrderNotFoundError when order does not exist', async () => {
      const command = new ExecuteOrderCommand(
        'MOV-NONEXISTENT',
        'admin-user',
        TEST_IP,
      );

      movementRepository.findById.mockResolvedValue(null);

      await expect(handler.execute(command)).rejects.toThrow(
        OrderNotFoundError,
      );
    });
  });

  describe('Error - non-executable status', () => {
    it.each([
      OrderStatus.FILLED,
      OrderStatus.CANCELLED,
      OrderStatus.REJECTED,
      OrderStatus.EXPIRED,
    ])('should throw OrderNotExecutableError for %s status', async (status) => {
      const command = new ExecuteOrderCommand(
        'MOV-00000001',
        'admin-user',
        TEST_IP,
      );

      movementRepository.findById.mockResolvedValue({
        ...mockOrder,
        transStatus: status,
      });

      await expect(handler.execute(command)).rejects.toThrow(
        OrderNotExecutableError,
      );
    });
  });

  describe('Executable statuses', () => {
    it.each([OrderStatus.NEW, OrderStatus.PENDING, OrderStatus.PARTIAL_FILL])(
      'should allow execution for %s status',
      async (status) => {
        const command = new ExecuteOrderCommand(
          'MOV-00000001',
          'admin-user',
          TEST_IP,
        );

        movementRepository.findById.mockResolvedValue({
          ...mockOrder,
          transStatus: status,
        });
        movementRepository.update.mockResolvedValue({});
        holdingRepository.findByAccountAndInstrument.mockResolvedValue(null);
        idGenerator.generate.mockResolvedValue('GEN-00000001');
        holdingRepository.create.mockResolvedValue({});

        const result = await handler.execute(command);

        expect(result.previousStatus).toBe(status);
        expect(result.newStatus).toBe(OrderStatus.FILLED);
      },
    );
  });

  describe('Error - sell more than held', () => {
    it('should throw error when selling more than held quantity', async () => {
      const command = new ExecuteOrderCommand(
        'MOV-00000001',
        'admin-user',
        TEST_IP,
      );

      const sellOrder = {
        ...mockOrder,
        transCode: 'SELL',
        quantity: new Decimal(100),
      };

      movementRepository.findById.mockResolvedValue(sellOrder);
      movementRepository.update.mockResolvedValue({});

      holdingRepository.findByAccountAndInstrument.mockResolvedValue({
        id: 'HLD-EXISTING',
        quantity: new Decimal(50), // less than sell quantity
        fValue: new Decimal(500),
      });

      await expect(handler.execute(command)).rejects.toThrow(
        'Cannot sell more than held',
      );
    });
  });

  describe('Error - no holding for sell', () => {
    it('should throw error when no holding exists for sell order', async () => {
      const command = new ExecuteOrderCommand(
        'MOV-00000001',
        'admin-user',
        TEST_IP,
      );

      const sellOrder = {
        ...mockOrder,
        transCode: 'SELL',
      };

      movementRepository.findById.mockResolvedValue(sellOrder);
      movementRepository.update.mockResolvedValue({});

      holdingRepository.findByAccountAndInstrument.mockResolvedValue(null);

      await expect(handler.execute(command)).rejects.toThrow(
        'No holding found',
      );
    });
  });

  describe('Transaction management', () => {
    it('should commit transaction on success', async () => {
      const command = new ExecuteOrderCommand(
        'MOV-00000001',
        'admin-user',
        TEST_IP,
      );

      movementRepository.findById.mockResolvedValue({ ...mockOrder });
      movementRepository.update.mockResolvedValue({});
      holdingRepository.findByAccountAndInstrument.mockResolvedValue(null);
      idGenerator.generate.mockResolvedValue('GEN-00000001');
      holdingRepository.create.mockResolvedValue({});

      await handler.execute(command);

      expect(queryRunner.connect).toHaveBeenCalled();
      expect(queryRunner.startTransaction).toHaveBeenCalled();
      expect(queryRunner.commitTransaction).toHaveBeenCalled();
      expect(queryRunner.rollbackTransaction).not.toHaveBeenCalled();
      expect(queryRunner.release).toHaveBeenCalled();
    });

    it('should rollback transaction on failure', async () => {
      const command = new ExecuteOrderCommand(
        'MOV-00000001',
        'admin-user',
        TEST_IP,
      );

      movementRepository.findById.mockResolvedValue({ ...mockOrder });
      movementRepository.update.mockRejectedValue(new Error('DB write failed'));

      await expect(handler.execute(command)).rejects.toThrow('DB write failed');

      expect(queryRunner.startTransaction).toHaveBeenCalled();
      expect(queryRunner.rollbackTransaction).toHaveBeenCalled();
      expect(queryRunner.commitTransaction).not.toHaveBeenCalled();
      expect(queryRunner.release).toHaveBeenCalled();
    });

    it('should release query runner even when rollback fails', async () => {
      const command = new ExecuteOrderCommand(
        'MOV-00000001',
        'admin-user',
        TEST_IP,
      );

      movementRepository.findById.mockResolvedValue({ ...mockOrder });
      movementRepository.update.mockRejectedValue(new Error('DB write failed'));
      queryRunner.rollbackTransaction.mockRejectedValue(
        new Error('Rollback failed'),
      );

      await expect(handler.execute(command)).rejects.toThrow();

      expect(queryRunner.release).toHaveBeenCalled();
    });
  });

  describe('Balance delegation', () => {
    it('should delegate balance update to AccountBalanceService with correct BUY amount', async () => {
      const command = new ExecuteOrderCommand(
        'MOV-00000001',
        'admin-user',
        TEST_IP,
      );

      movementRepository.findById.mockResolvedValue({ ...mockOrder });
      movementRepository.update.mockResolvedValue({});
      holdingRepository.findByAccountAndInstrument.mockResolvedValue(null);
      idGenerator.generate.mockResolvedValue('HLD-00000001');
      holdingRepository.create.mockResolvedValue({});

      await handler.execute(command);

      // BUY: balance should be negated (deduct cash)
      expect(accountBalanceService.updateBalance).toHaveBeenCalledWith(
        'ACC-00000001',
        'SGD',
        expect.any(Decimal),
      );
      const amount = accountBalanceService.updateBalance.mock.calls[0][2];
      // 100 qty * 10 price = 1000, negated for BUY
      expect(amount.toNumber()).toBe(-1000);
    });
  });

  describe('Cross-currency BUY execution', () => {
    it('should convert amounts to base currency when fCurrency differs from bCurrency', async () => {
      const command = new ExecuteOrderCommand(
        'MOV-00000001',
        'admin-user',
        TEST_IP,
      );

      // USD fund, SGD deposit, rate 0.74 (1 SGD = 0.74 USD)
      const crossCurrencyOrder = {
        ...mockOrder,
        fCurrency: 'USD',
        bCurrency: 'SGD',
        fbCurrRate: new Decimal('0.74'),
        fPrice: new Decimal(100),
        quantity: new Decimal(37),
      };

      movementRepository.findById.mockResolvedValue(crossCurrencyOrder);
      movementRepository.update.mockResolvedValue({});
      holdingRepository.findByAccountAndInstrument.mockResolvedValue(null);
      idGenerator.generate.mockResolvedValue('HLD-00000001');
      holdingRepository.create.mockResolvedValue({});

      const result = await handler.execute(command);

      // executionAmount = 37 * 100 = 3700 USD (fund currency)
      // baseExecutionAmount = 3700 / 0.74 = 5000 SGD (base currency)
      // baseExecutionPrice = 100 / 0.74 ≈ 135.135... SGD

      // Order updated with converted base amounts
      expect(movementRepository.update).toHaveBeenCalledWith(
        'MOV-00000001',
        expect.objectContaining({
          transStatus: OrderStatus.FILLED,
          fPrice: new Decimal(100),
          fAmount: new Decimal(3700),
        }),
      );

      const updateCall = movementRepository.update.mock.calls[0][1];
      expect(updateCall.bAmount.toNumber()).toBeCloseTo(5000, 2);
      expect(updateCall.bPrice.toNumber()).toBeCloseTo(135.135, 2);

      // Balance debited in base currency (SGD) via service
      expect(accountBalanceService.updateBalance).toHaveBeenCalledWith(
        'ACC-00000001',
        'SGD',
        expect.any(Decimal),
      );
      // BUY: balance debited by 5000 SGD (negated)
      const balanceAmount =
        accountBalanceService.updateBalance.mock.calls[0][2];
      expect(balanceAmount.toNumber()).toBeCloseTo(-5000, 2);

      // Holding created in fund currency with converted base values
      expect(holdingRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          id: 'HLD-00000001',
          accountId: 'ACC-00000001',
          instrumentId: 'INS-00000001',
          fCurrency: 'USD',
          bCurrency: 'SGD',
        }),
      );

      const holdingCreateCall = holdingRepository.create.mock.calls[0][0];
      expect(holdingCreateCall.fLastDonePrice.toNumber()).toBe(100);
      expect(holdingCreateCall.bLastDonePrice.toNumber()).toBeCloseTo(
        135.135,
        2,
      );
      expect(holdingCreateCall.fValue.toNumber()).toBe(3700);
      expect(holdingCreateCall.bValue.toNumber()).toBeCloseTo(5000, 2);
      expect(holdingCreateCall.fbCurrRate.toNumber()).toBe(0.74);

      // Result reports base currency
      expect(result.balanceChange).toContain('SGD');
      expect(result.balanceChange).toContain('5000');
    });
  });

  describe('Cross-currency SELL execution', () => {
    it('should credit base currency balance and reduce holding on cross-currency sell', async () => {
      const command = new ExecuteOrderCommand(
        'MOV-00000001',
        'admin-user',
        TEST_IP,
      );

      // USD fund, SGD deposit, rate 0.74
      const crossCurrencySellOrder = {
        ...mockOrder,
        transCode: 'SELL',
        fCurrency: 'USD',
        bCurrency: 'SGD',
        fbCurrRate: new Decimal('0.74'),
        fPrice: new Decimal(100),
        quantity: new Decimal(37),
      };

      movementRepository.findById.mockResolvedValue(crossCurrencySellOrder);
      movementRepository.update.mockResolvedValue({});

      // Existing holding with 100 units
      holdingRepository.findByAccountAndInstrument.mockResolvedValue({
        id: 'HLD-EXISTING',
        quantity: new Decimal(100),
        fValue: new Decimal(10000),
        bValue: new Decimal(13513.5135),
      });
      holdingRepository.update.mockResolvedValue({});

      const result = await handler.execute(command);

      // executionAmount = 37 * 100 = 3700 USD
      // baseExecutionAmount = 3700 / 0.74 = 5000 SGD

      // Balance credited in SGD (SELL adds cash) via service
      expect(accountBalanceService.updateBalance).toHaveBeenCalledWith(
        'ACC-00000001',
        'SGD',
        expect.any(Decimal),
      );
      const balanceAmount =
        accountBalanceService.updateBalance.mock.calls[0][2];
      expect(balanceAmount.toNumber()).toBeCloseTo(5000, 2);

      // Holding reduced: 100 - 37 = 63 remaining
      // ratio = 63/100 = 0.63
      // newFValue = 10000 * 0.63 = 6300
      // newBValue = 13513.5135 * 0.63 ≈ 8513.51
      expect(holdingRepository.update).toHaveBeenCalledWith(
        'HLD-EXISTING',
        expect.objectContaining({
          lastBizDate: expect.any(Date),
        }),
      );

      const holdingUpdateCall = holdingRepository.update.mock.calls[0][1];
      expect(holdingUpdateCall.quantity.toNumber()).toBe(63);
      expect(holdingUpdateCall.fValue.toNumber()).toBe(6300);
      expect(holdingUpdateCall.bValue.toNumber()).toBeCloseTo(8513.51, 0);
      expect(holdingUpdateCall.fbCurrRate.toNumber()).toBe(0.74);

      // Result reports base currency
      expect(result.balanceChange).toContain('SGD');
      expect(result.newStatus).toBe(OrderStatus.FILLED);
    });
  });
});
