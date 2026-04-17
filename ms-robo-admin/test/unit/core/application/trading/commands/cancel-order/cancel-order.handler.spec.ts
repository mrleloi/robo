import { CancelOrderHandler } from '@core/application/trading/commands/cancel-order/cancel-order.handler';
import { CancelOrderCommand } from '@core/application/trading/commands/cancel-order/cancel-order.command';
import { OrderStatus } from '@persistence/entities';
import { OrderValidationService } from '@core/domain/trading/services';
import {
  OrderNotFoundError,
  OrderCannotBeCancelledError,
  AccountAccessDeniedForOrderError,
} from '@core/domain/trading/errors';
import {
  createMockAccountRepository,
  createMockAccountMovementRepository,
} from '@test/helpers';
import { TEST_IPS } from '@test/fixtures/test-credentials';

describe('CancelOrderHandler', () => {
  let handler: CancelOrderHandler;
  let accountRepository: ReturnType<typeof createMockAccountRepository>;
  let movementRepository: ReturnType<
    typeof createMockAccountMovementRepository
  >;
  let validationService: jest.Mocked<OrderValidationService>;

  const mockOrder = {
    id: 'ORD-00000001',
    accountId: 'ACC-00000001',
    transRefCode: 'TRX-12345',
    transStatus: OrderStatus.PENDING,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(() => {
    accountRepository = createMockAccountRepository();
    movementRepository = createMockAccountMovementRepository();

    validationService = {
      validateOrderParams: jest.fn(),
      validateAccountAccess: jest.fn(),
      validateInstrument: jest.fn(),
      validateLotSize: jest.fn(),
      validateBuyOrder: jest.fn(),
      validateSellOrder: jest.fn(),
      canCancelOrder: jest.fn(),
      getOpenOrderStatuses: jest.fn(),
      calculateSettlementDate: jest.fn(),
    } as unknown as jest.Mocked<OrderValidationService>;

    handler = new CancelOrderHandler(
      accountRepository,
      movementRepository,
      validationService,
    );
  });

  describe('execute', () => {
    it('should cancel order successfully', async () => {
      // Arrange
      const command = new CancelOrderCommand(
        'ORD-00000001',
        'USR-00000001',
        'USR-00000001',
        '192.168.1.1',
      );

      const cancelledOrder = {
        ...mockOrder,
        transStatus: OrderStatus.CANCELLED,
      };

      movementRepository.findById.mockResolvedValue(mockOrder as any);
      accountRepository.isOwnedByUser.mockResolvedValue(true);
      validationService.canCancelOrder.mockReturnValue(true);
      movementRepository.updateStatus.mockResolvedValue(cancelledOrder as any);

      // Act
      const result = await handler.execute(command);

      // Assert
      expect(result).toBeDefined();
      expect(result.orderId).toBe('ORD-00000001');
      expect(result.transRefCode).toBe('TRX-12345');
      expect(result.previousStatus).toBe(OrderStatus.PENDING);
      expect(result.currentStatus).toBe(OrderStatus.CANCELLED);
      expect(result.message).toBe('Order cancelled successfully');
    });

    it('should throw OrderNotFoundError when order does not exist', async () => {
      // Arrange
      const command = new CancelOrderCommand(
        'ORD-99999999',
        'USR-00000001',
        'USR-00000001',
      );

      movementRepository.findById.mockResolvedValue(null);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(
        OrderNotFoundError,
      );
      expect(movementRepository.updateStatus).not.toHaveBeenCalled();
    });

    it('should throw AccountAccessDeniedForOrderError when user does not own the account', async () => {
      // Arrange
      const command = new CancelOrderCommand(
        'ORD-00000001',
        'USR-00000002', // Different user
        'USR-00000002',
      );

      movementRepository.findById.mockResolvedValue(mockOrder as any);
      accountRepository.isOwnedByUser.mockResolvedValue(false);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(
        AccountAccessDeniedForOrderError,
      );
      expect(movementRepository.updateStatus).not.toHaveBeenCalled();
    });

    it('should throw OrderCannotBeCancelledError when order status is FILLED', async () => {
      // Arrange
      const filledOrder = {
        ...mockOrder,
        transStatus: OrderStatus.FILLED,
      };

      const command = new CancelOrderCommand(
        'ORD-00000001',
        'USR-00000001',
        'USR-00000001',
      );

      movementRepository.findById.mockResolvedValue(filledOrder as any);
      accountRepository.isOwnedByUser.mockResolvedValue(true);
      validationService.canCancelOrder.mockReturnValue(false);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(
        OrderCannotBeCancelledError,
      );
    });

    it('should throw OrderCannotBeCancelledError when order is already cancelled', async () => {
      // Arrange
      const cancelledOrder = {
        ...mockOrder,
        transStatus: OrderStatus.CANCELLED,
      };

      const command = new CancelOrderCommand(
        'ORD-00000001',
        'USR-00000001',
        'USR-00000001',
      );

      movementRepository.findById.mockResolvedValue(cancelledOrder as any);
      accountRepository.isOwnedByUser.mockResolvedValue(true);
      validationService.canCancelOrder.mockReturnValue(false);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(
        OrderCannotBeCancelledError,
      );
    });

    it('should call updateStatus with correct parameters', async () => {
      // Arrange
      const command = new CancelOrderCommand(
        'ORD-00000001',
        'USR-00000001',
        'admin',
        TEST_IPS.DEFAULT,
      );

      const cancelledOrder = {
        ...mockOrder,
        transStatus: OrderStatus.CANCELLED,
      };

      movementRepository.findById.mockResolvedValue(mockOrder as any);
      accountRepository.isOwnedByUser.mockResolvedValue(true);
      validationService.canCancelOrder.mockReturnValue(true);
      movementRepository.updateStatus.mockResolvedValue(cancelledOrder as any);

      // Act
      await handler.execute(command);

      // Assert
      expect(movementRepository.updateStatus).toHaveBeenCalledWith(
        'ORD-00000001',
        OrderStatus.CANCELLED,
        'admin',
        TEST_IPS.DEFAULT,
      );
    });

    it('should allow cancellation of NEW orders', async () => {
      // Arrange
      const newOrder = {
        ...mockOrder,
        transStatus: OrderStatus.NEW,
      };

      const command = new CancelOrderCommand(
        'ORD-00000001',
        'USR-00000001',
        'USR-00000001',
      );

      const cancelledOrder = {
        ...newOrder,
        transStatus: OrderStatus.CANCELLED,
      };

      movementRepository.findById.mockResolvedValue(newOrder as any);
      accountRepository.isOwnedByUser.mockResolvedValue(true);
      validationService.canCancelOrder.mockReturnValue(true);
      movementRepository.updateStatus.mockResolvedValue(cancelledOrder as any);

      // Act
      const result = await handler.execute(command);

      // Assert
      expect(result.previousStatus).toBe(OrderStatus.NEW);
      expect(result.currentStatus).toBe(OrderStatus.CANCELLED);
    });

    it('should allow cancellation of PARTIAL_FILL orders', async () => {
      // Arrange
      const partialOrder = {
        ...mockOrder,
        transStatus: OrderStatus.PARTIAL_FILL,
      };

      const command = new CancelOrderCommand(
        'ORD-00000001',
        'USR-00000001',
        'USR-00000001',
      );

      const cancelledOrder = {
        ...partialOrder,
        transStatus: OrderStatus.CANCELLED,
      };

      movementRepository.findById.mockResolvedValue(partialOrder as any);
      accountRepository.isOwnedByUser.mockResolvedValue(true);
      validationService.canCancelOrder.mockReturnValue(true);
      movementRepository.updateStatus.mockResolvedValue(cancelledOrder as any);

      // Act
      const result = await handler.execute(command);

      // Assert
      expect(result.previousStatus).toBe(OrderStatus.PARTIAL_FILL);
      expect(result.currentStatus).toBe(OrderStatus.CANCELLED);
    });
  });
});
