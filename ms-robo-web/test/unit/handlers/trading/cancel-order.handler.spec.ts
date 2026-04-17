import { CancelOrderHandler } from '@core/application/trading/commands/cancel-order/cancel-order.handler';
import { CancelOrderCommand } from '@core/application/trading/commands/cancel-order/cancel-order.command';
import { OrderStatus } from '@persistence/entities';
import { OrderValidationService } from '@core/domain/trading/services';
import {
  OrderNotFoundError,
  OrderCannotBeCancelledError,
  AccountAccessDeniedForOrderError,
} from '@core/domain/trading/errors';
import { TEST_IP } from '../../utils/test-builder';

describe('CancelOrderHandler', () => {
  let handler: CancelOrderHandler;
  let accountRepository: any;
  let movementRepository: any;
  let validationService: OrderValidationService;

  const mockOrder = {
    id: 'MOV-00000001',
    accountId: 'ACC-00000001',
    transRefCode: 'ORD-123-ABC',
    transStatus: OrderStatus.NEW,
  };

  beforeEach(() => {
    accountRepository = {
      isOwnedByUser: jest.fn(),
    };

    movementRepository = {
      findById: jest.fn(),
      updateStatus: jest.fn(),
    };

    validationService = new OrderValidationService();

    handler = new CancelOrderHandler(
      accountRepository,
      movementRepository,
      validationService,
    );
  });

  describe('execute', () => {
    it('should cancel a NEW order successfully', async () => {
      const command = new CancelOrderCommand(
        'MOV-00000001',
        'user-123',
        'user-123',
        TEST_IP,
      );

      movementRepository.findById.mockResolvedValue(mockOrder);
      accountRepository.isOwnedByUser.mockResolvedValue(true);
      movementRepository.updateStatus.mockResolvedValue({
        ...mockOrder,
        transStatus: OrderStatus.CANCELLED,
      });

      const result = await handler.execute(command);

      expect(result.orderId).toBe('MOV-00000001');
      expect(result.previousStatus).toBe(OrderStatus.NEW);
      expect(result.currentStatus).toBe(OrderStatus.CANCELLED);
      expect(result.message).toBe('Order cancelled successfully');
      expect(movementRepository.updateStatus).toHaveBeenCalledWith(
        'MOV-00000001',
        OrderStatus.CANCELLED,
        'user-123',
        TEST_IP,
      );
    });

    it('should cancel a PENDING order successfully', async () => {
      const command = new CancelOrderCommand(
        'MOV-00000002',
        'user-123',
        'user-123',
      );

      const pendingOrder = {
        ...mockOrder,
        id: 'MOV-00000002',
        transStatus: OrderStatus.PENDING,
      };

      movementRepository.findById.mockResolvedValue(pendingOrder);
      accountRepository.isOwnedByUser.mockResolvedValue(true);
      movementRepository.updateStatus.mockResolvedValue({
        ...pendingOrder,
        transStatus: OrderStatus.CANCELLED,
      });

      const result = await handler.execute(command);

      expect(result.previousStatus).toBe(OrderStatus.PENDING);
      expect(result.currentStatus).toBe(OrderStatus.CANCELLED);
    });

    it('should cancel a PARTIAL_FILL order successfully', async () => {
      const command = new CancelOrderCommand(
        'MOV-00000003',
        'user-123',
        'user-123',
      );

      const partialOrder = {
        ...mockOrder,
        id: 'MOV-00000003',
        transStatus: OrderStatus.PARTIAL_FILL,
      };

      movementRepository.findById.mockResolvedValue(partialOrder);
      accountRepository.isOwnedByUser.mockResolvedValue(true);
      movementRepository.updateStatus.mockResolvedValue({
        ...partialOrder,
        transStatus: OrderStatus.CANCELLED,
      });

      const result = await handler.execute(command);

      expect(result.previousStatus).toBe(OrderStatus.PARTIAL_FILL);
      expect(result.currentStatus).toBe(OrderStatus.CANCELLED);
    });

    it('should throw error when order not found', async () => {
      const command = new CancelOrderCommand(
        'MOV-NONEXISTENT',
        'user-123',
        'user-123',
      );

      movementRepository.findById.mockResolvedValue(null);

      await expect(handler.execute(command)).rejects.toThrow(
        OrderNotFoundError,
      );
    });

    it('should throw error when user does not have access', async () => {
      const command = new CancelOrderCommand(
        'MOV-00000001',
        'other-user',
        'other-user',
      );

      movementRepository.findById.mockResolvedValue(mockOrder);
      accountRepository.isOwnedByUser.mockResolvedValue(false);

      await expect(handler.execute(command)).rejects.toThrow(
        AccountAccessDeniedForOrderError,
      );
    });

    it('should throw error for FILLED order', async () => {
      const command = new CancelOrderCommand(
        'MOV-00000004',
        'user-123',
        'user-123',
      );

      const filledOrder = {
        ...mockOrder,
        id: 'MOV-00000004',
        transStatus: OrderStatus.FILLED,
      };

      movementRepository.findById.mockResolvedValue(filledOrder);
      accountRepository.isOwnedByUser.mockResolvedValue(true);

      await expect(handler.execute(command)).rejects.toThrow(
        OrderCannotBeCancelledError,
      );
    });

    it('should throw error for already CANCELLED order', async () => {
      const command = new CancelOrderCommand(
        'MOV-00000005',
        'user-123',
        'user-123',
      );

      const cancelledOrder = {
        ...mockOrder,
        id: 'MOV-00000005',
        transStatus: OrderStatus.CANCELLED,
      };

      movementRepository.findById.mockResolvedValue(cancelledOrder);
      accountRepository.isOwnedByUser.mockResolvedValue(true);

      await expect(handler.execute(command)).rejects.toThrow(
        OrderCannotBeCancelledError,
      );
    });

    it('should throw error for REJECTED order', async () => {
      const command = new CancelOrderCommand(
        'MOV-00000006',
        'user-123',
        'user-123',
      );

      const rejectedOrder = {
        ...mockOrder,
        id: 'MOV-00000006',
        transStatus: OrderStatus.REJECTED,
      };

      movementRepository.findById.mockResolvedValue(rejectedOrder);
      accountRepository.isOwnedByUser.mockResolvedValue(true);

      await expect(handler.execute(command)).rejects.toThrow(
        OrderCannotBeCancelledError,
      );
    });
  });
});
