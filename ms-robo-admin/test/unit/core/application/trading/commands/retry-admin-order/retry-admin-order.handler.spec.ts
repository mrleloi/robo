import { RetryAdminOrderHandler } from '@core/application/trading/commands/retry-admin-order/retry-admin-order.handler';
import { RetryAdminOrderCommand } from '@core/application/trading/commands/retry-admin-order/retry-admin-order.command';
import { RetryAdminOrderResult } from '@core/application/trading/commands/retry-admin-order/retry-admin-order.result';
import { OrderStatus } from '@persistence/entities';
import {
  OrderNotFoundError,
  OrderCannotBeRetriedError,
} from '@core/domain/trading/errors';
import {
  createMockAccountMovementRepository,
  createMockFnzOrderPort,
} from '@test/helpers';

describe('RetryAdminOrderHandler', () => {
  let handler: RetryAdminOrderHandler;
  let movementRepository: ReturnType<
    typeof createMockAccountMovementRepository
  >;
  let fnzOrderPort: ReturnType<typeof createMockFnzOrderPort>;

  const mockOrder = {
    id: 'MOV-001',
    transRefCode: 'ORD-123',
    accountId: 'ACC-001',
    instrumentId: 'INST-001',
    transCode: 'BUY',
    transSubCode: 'MARKET',
    transStatus: OrderStatus.REJECTED,
    quantity: { toString: () => '10' },
    fPrice: { toString: () => '100' },
    fCurrency: 'SGD',
  };

  beforeEach(() => {
    movementRepository = createMockAccountMovementRepository();
    fnzOrderPort = createMockFnzOrderPort();

    handler = new RetryAdminOrderHandler(movementRepository, fnzOrderPort);
  });

  it('should throw OrderNotFoundError when order does not exist', async () => {
    movementRepository.findById.mockResolvedValue(null);
    const command = new RetryAdminOrderCommand('MOV-999', 'admin');

    await expect(handler.execute(command)).rejects.toThrow(OrderNotFoundError);
  });

  it('should throw OrderCannotBeRetriedError when order is not REJECTED', async () => {
    movementRepository.findById.mockResolvedValue({
      ...mockOrder,
      transStatus: OrderStatus.FILLED,
    } as any);

    const command = new RetryAdminOrderCommand('MOV-001', 'admin');

    await expect(handler.execute(command)).rejects.toThrow(
      OrderCannotBeRetriedError,
    );
  });

  it('should retry order and return success when FNZ accepts', async () => {
    movementRepository.findById
      .mockResolvedValueOnce(mockOrder as any)
      .mockResolvedValueOnce({
        ...mockOrder,
        transStatus: OrderStatus.PENDING,
      } as any);

    fnzOrderPort.submitOrders.mockResolvedValue([
      {
        orderId: 'MOV-001',
        externalRefCode: 'FNZ-NEW-001',
        status: 'ACCEPTED',
      },
    ]);

    const command = new RetryAdminOrderCommand('MOV-001', 'admin', '127.0.0.1');
    const result = await handler.execute(command);

    expect(result).toBeInstanceOf(RetryAdminOrderResult);
    expect(result.previousStatus).toBe(OrderStatus.REJECTED);
    expect(result.eTransCode).toBe('FNZ-NEW-001');
    expect(result.message).toContain('successfully');
    expect(movementRepository.updateStatus).toHaveBeenCalledWith(
      'MOV-001',
      OrderStatus.PENDING,
      'admin',
      '127.0.0.1',
    );
    expect(movementRepository.update).toHaveBeenCalledWith('MOV-001', {
      eTransCode: 'FNZ-NEW-001',
      updatedBy: 'admin',
      updatedIp: '127.0.0.1',
    });
  });

  it('should handle FNZ rejection on retry', async () => {
    movementRepository.findById
      .mockResolvedValueOnce(mockOrder as any)
      .mockResolvedValueOnce({
        ...mockOrder,
        transStatus: OrderStatus.REJECTED,
      } as any);

    fnzOrderPort.submitOrders.mockResolvedValue([
      {
        orderId: 'MOV-001',
        externalRefCode: '',
        status: 'REJECTED',
        message: 'Instrument suspended',
      },
    ]);

    const command = new RetryAdminOrderCommand('MOV-001', 'admin');
    const result = await handler.execute(command);

    expect(result.eTransCode).toBeNull();
    expect(result.message).toContain('failed');
    expect(movementRepository.updateStatus).toHaveBeenCalledWith(
      'MOV-001',
      OrderStatus.REJECTED,
      'admin',
      undefined,
    );
  });

  it('should submit correct order data to FNZ', async () => {
    movementRepository.findById
      .mockResolvedValueOnce(mockOrder as any)
      .mockResolvedValueOnce(mockOrder as any);

    fnzOrderPort.submitOrders.mockResolvedValue([
      { orderId: 'MOV-001', externalRefCode: 'FNZ-001', status: 'ACCEPTED' },
    ]);

    const command = new RetryAdminOrderCommand('MOV-001', 'admin');
    await handler.execute(command);

    expect(fnzOrderPort.submitOrders).toHaveBeenCalledWith([
      expect.objectContaining({
        orderId: 'MOV-001',
        transRefCode: 'ORD-123',
        accountId: 'ACC-001',
        instrumentId: 'INST-001',
        side: 'BUY',
        currency: 'SGD',
      }),
    ]);
  });
});
