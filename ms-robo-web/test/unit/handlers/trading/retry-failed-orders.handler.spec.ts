import { RetryFailedOrdersHandler } from '@core/application/trading/commands/retry-failed-orders/retry-failed-orders.handler';
import { RetryFailedOrdersCommand } from '@core/application/trading/commands/retry-failed-orders/retry-failed-orders.command';
import { OrderStatus } from '@persistence/entities';
import { Decimal } from 'decimal.js';

describe('RetryFailedOrdersHandler', () => {
  let handler: RetryFailedOrdersHandler;
  let fnzOrderPort: any;
  let movementRepository: any;

  beforeEach(() => {
    fnzOrderPort = {
      submitOrders: jest.fn(),
    };
    movementRepository = {
      findByAccount: jest.fn(),
      updateStatus: jest.fn(),
      update: jest.fn(),
    };
    handler = new RetryFailedOrdersHandler(fnzOrderPort, movementRepository);
  });

  it('should return zero counts when no rejected orders found', async () => {
    movementRepository.findByAccount.mockResolvedValue([]);

    const command = new RetryFailedOrdersCommand('acc-1', 'fund-1', 'user-1');
    const result = await handler.execute(command);

    expect(result.retriedCount).toBe(0);
    expect(result.acceptedCount).toBe(0);
    expect(result.rejectedCount).toBe(0);
    expect(result.message).toContain('No rejected orders');
    expect(fnzOrderPort.submitOrders).not.toHaveBeenCalled();
  });

  it('should skip movements that do not match funding request or are not rejected BUY orders', async () => {
    movementRepository.findByAccount.mockResolvedValue([
      {
        id: 'mov-1',
        relDocNo: 'other-fund',
        transCode: 'BUY',
        transStatus: OrderStatus.REJECTED,
      },
      {
        id: 'mov-2',
        relDocNo: 'fund-1',
        transCode: 'SELL',
        transStatus: OrderStatus.REJECTED,
      },
      {
        id: 'mov-3',
        relDocNo: 'fund-1',
        transCode: 'BUY',
        transStatus: OrderStatus.PENDING,
      },
    ]);

    const command = new RetryFailedOrdersCommand('acc-1', 'fund-1', 'user-1');
    const result = await handler.execute(command);

    expect(result.retriedCount).toBe(0);
    expect(fnzOrderPort.submitOrders).not.toHaveBeenCalled();
  });

  it('should retry all rejected orders and handle full success', async () => {
    const rejectedOrders = [
      {
        id: 'mov-1',
        relDocNo: 'fund-1',
        transCode: 'BUY',
        transStatus: OrderStatus.REJECTED,
        transRefCode: 'ref-1',
        accountId: 'acc-1',
        instrumentId: 'inst-1',
        quantity: new Decimal(100),
        fPrice: new Decimal(10),
        fCurrency: 'SGD',
      },
      {
        id: 'mov-2',
        relDocNo: 'fund-1',
        transCode: 'BUY',
        transStatus: OrderStatus.REJECTED,
        transRefCode: 'ref-2',
        accountId: 'acc-1',
        instrumentId: 'inst-2',
        quantity: new Decimal(50),
        fPrice: new Decimal(20),
        fCurrency: 'USD',
      },
    ];

    movementRepository.findByAccount.mockResolvedValue(rejectedOrders);
    movementRepository.updateStatus.mockResolvedValue({});
    movementRepository.update.mockResolvedValue({});
    fnzOrderPort.submitOrders.mockResolvedValue([
      { orderId: 'mov-1', externalRefCode: 'ext-1', status: 'ACCEPTED' },
      { orderId: 'mov-2', externalRefCode: 'ext-2', status: 'ACCEPTED' },
    ]);

    const command = new RetryFailedOrdersCommand(
      'acc-1',
      'fund-1',
      'user-1',
      '127.0.0.1',
    );
    const result = await handler.execute(command);

    expect(result.retriedCount).toBe(2);
    expect(result.acceptedCount).toBe(2);
    expect(result.rejectedCount).toBe(0);

    // Verify status was reset to PENDING for both orders
    expect(movementRepository.updateStatus).toHaveBeenCalledWith(
      'mov-1',
      OrderStatus.PENDING,
      'user-1',
      '127.0.0.1',
    );
    expect(movementRepository.updateStatus).toHaveBeenCalledWith(
      'mov-2',
      OrderStatus.PENDING,
      'user-1',
      '127.0.0.1',
    );

    // Verify external ref codes were saved
    expect(movementRepository.update).toHaveBeenCalledWith('mov-1', {
      eTransCode: 'ext-1',
    });
    expect(movementRepository.update).toHaveBeenCalledWith('mov-2', {
      eTransCode: 'ext-2',
    });
  });

  it('should handle partial success (some orders rejected by FNZ)', async () => {
    const rejectedOrders = [
      {
        id: 'mov-1',
        relDocNo: 'fund-1',
        transCode: 'BUY',
        transStatus: OrderStatus.REJECTED,
        transRefCode: 'ref-1',
        accountId: 'acc-1',
        instrumentId: 'inst-1',
        quantity: new Decimal(100),
        fPrice: new Decimal(10),
        fCurrency: 'SGD',
      },
      {
        id: 'mov-2',
        relDocNo: 'fund-1',
        transCode: 'BUY',
        transStatus: OrderStatus.REJECTED,
        transRefCode: 'ref-2',
        accountId: 'acc-1',
        instrumentId: null,
        quantity: null,
        fPrice: null,
        fCurrency: null,
      },
    ];

    movementRepository.findByAccount.mockResolvedValue(rejectedOrders);
    movementRepository.updateStatus.mockResolvedValue({});
    movementRepository.update.mockResolvedValue({});
    fnzOrderPort.submitOrders.mockResolvedValue([
      { orderId: 'mov-1', externalRefCode: 'ext-1', status: 'ACCEPTED' },
      { orderId: 'mov-2', externalRefCode: '', status: 'REJECTED' },
    ]);

    const command = new RetryFailedOrdersCommand('acc-1', 'fund-1', 'user-1');
    const result = await handler.execute(command);

    expect(result.retriedCount).toBe(2);
    expect(result.acceptedCount).toBe(1);
    expect(result.rejectedCount).toBe(1);

    // Accepted order gets eTransCode updated
    expect(movementRepository.update).toHaveBeenCalledWith('mov-1', {
      eTransCode: 'ext-1',
    });

    // Rejected order gets status set back to REJECTED
    expect(movementRepository.updateStatus).toHaveBeenCalledWith(
      'mov-2',
      OrderStatus.REJECTED,
      'user-1',
      undefined,
    );
  });
});
