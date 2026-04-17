import { ReconcileOrdersHandler } from '@core/application/trading/commands/reconcile-orders/reconcile-orders.handler';
import { ReconcileOrdersCommand } from '@core/application/trading/commands/reconcile-orders/reconcile-orders.command';
import { ReconcileOrdersResult } from '@core/application/trading/commands/reconcile-orders/reconcile-orders.result';
import { OrderStatus } from '@persistence/entities';
import {
  createMockAccountMovementRepository,
  createMockFnzOrderPort,
} from '@test/helpers';

describe('ReconcileOrdersHandler', () => {
  let handler: ReconcileOrdersHandler;
  let movementRepository: ReturnType<
    typeof createMockAccountMovementRepository
  >;
  let fnzOrderPort: ReturnType<typeof createMockFnzOrderPort>;

  beforeEach(() => {
    movementRepository = createMockAccountMovementRepository();
    fnzOrderPort = createMockFnzOrderPort();

    handler = new ReconcileOrdersHandler(movementRepository, fnzOrderPort);
  });

  const command = new ReconcileOrdersCommand('admin', '127.0.0.1');

  it('should return empty result when no pending orders found', async () => {
    movementRepository.findByAccountWithFilters.mockResolvedValue({
      data: [],
      total: 0,
      page: 1,
      limit: 1000,
      totalPages: 0,
    });

    const result = await handler.execute(command);

    expect(result).toBeInstanceOf(ReconcileOrdersResult);
    expect(result.totalProcessed).toBe(0);
    expect(result.message).toContain('No pending orders');
  });

  it('should skip orders without eTransCode', async () => {
    movementRepository.findByAccountWithFilters.mockResolvedValue({
      data: [
        { id: 'MOV-001', eTransCode: null, transStatus: OrderStatus.PENDING },
      ],
      total: 1,
      page: 1,
      limit: 1000,
      totalPages: 1,
    });

    const result = await handler.execute(command);

    expect(result.totalProcessed).toBe(0);
    expect(fnzOrderPort.getOrderStatuses).not.toHaveBeenCalled();
  });

  it('should update FILLED orders', async () => {
    movementRepository.findByAccountWithFilters.mockResolvedValue({
      data: [
        {
          id: 'MOV-001',
          eTransCode: 'FNZ-001',
          transRefCode: 'ORD-001',
          transStatus: OrderStatus.PENDING,
        },
      ],
      total: 1,
      page: 1,
      limit: 1000,
      totalPages: 1,
    });

    fnzOrderPort.getOrderStatuses.mockResolvedValue([
      { externalRefCode: 'FNZ-001', status: 'FILLED' },
    ]);

    const result = await handler.execute(command);

    expect(result.filledCount).toBe(1);
    expect(result.totalUpdated).toBe(1);
    expect(movementRepository.updateStatus).toHaveBeenCalledWith(
      'MOV-001',
      OrderStatus.FILLED,
      'admin',
      '127.0.0.1',
    );
  });

  it('should update REJECTED and CANCELLED orders', async () => {
    movementRepository.findByAccountWithFilters.mockResolvedValue({
      data: [
        {
          id: 'MOV-001',
          eTransCode: 'FNZ-001',
          transRefCode: 'ORD-001',
          transStatus: OrderStatus.PENDING,
        },
        {
          id: 'MOV-002',
          eTransCode: 'FNZ-002',
          transRefCode: 'ORD-002',
          transStatus: OrderStatus.PENDING,
        },
      ],
      total: 2,
      page: 1,
      limit: 1000,
      totalPages: 1,
    });

    fnzOrderPort.getOrderStatuses.mockResolvedValue([
      { externalRefCode: 'FNZ-001', status: 'REJECTED' },
      { externalRefCode: 'FNZ-002', status: 'CANCELLED' },
    ]);

    const result = await handler.execute(command);

    expect(result.rejectedCount).toBe(2);
    expect(result.filledCount).toBe(0);
    expect(movementRepository.updateStatus).toHaveBeenCalledTimes(2);
  });

  it('should leave unchanged orders when FNZ status is PENDING', async () => {
    movementRepository.findByAccountWithFilters.mockResolvedValue({
      data: [
        {
          id: 'MOV-001',
          eTransCode: 'FNZ-001',
          transRefCode: 'ORD-001',
          transStatus: OrderStatus.PENDING,
        },
      ],
      total: 1,
      page: 1,
      limit: 1000,
      totalPages: 1,
    });

    fnzOrderPort.getOrderStatuses.mockResolvedValue([
      { externalRefCode: 'FNZ-001', status: 'PENDING' },
    ]);

    const result = await handler.execute(command);

    expect(result.unchangedCount).toBe(1);
    expect(result.totalUpdated).toBe(0);
    expect(movementRepository.updateStatus).not.toHaveBeenCalled();
  });

  it('should handle mixed statuses', async () => {
    movementRepository.findByAccountWithFilters.mockResolvedValue({
      data: [
        {
          id: 'MOV-001',
          eTransCode: 'FNZ-001',
          transRefCode: 'ORD-001',
          transStatus: OrderStatus.PENDING,
        },
        {
          id: 'MOV-002',
          eTransCode: 'FNZ-002',
          transRefCode: 'ORD-002',
          transStatus: OrderStatus.PENDING,
        },
        {
          id: 'MOV-003',
          eTransCode: 'FNZ-003',
          transRefCode: 'ORD-003',
          transStatus: OrderStatus.PARTIAL_FILL,
        },
      ],
      total: 3,
      page: 1,
      limit: 1000,
      totalPages: 1,
    });

    fnzOrderPort.getOrderStatuses.mockResolvedValue([
      { externalRefCode: 'FNZ-001', status: 'FILLED' },
      { externalRefCode: 'FNZ-002', status: 'REJECTED' },
      // FNZ-003 not returned = unchanged
    ]);

    const result = await handler.execute(command);

    expect(result.totalProcessed).toBe(3);
    expect(result.filledCount).toBe(1);
    expect(result.rejectedCount).toBe(1);
    expect(result.unchangedCount).toBe(1);
    expect(result.updatedOrders).toHaveLength(2);
  });
});
