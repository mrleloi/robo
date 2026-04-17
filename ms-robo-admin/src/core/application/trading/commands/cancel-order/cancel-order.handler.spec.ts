import { CancelOrderHandler } from './cancel-order.handler';
import { CancelOrderCommand } from './cancel-order.command';
import { AccountRepository } from '@persistence/repositories';
import { AccountMovementRepository } from '@persistence/repositories';
import { OrderValidationService } from '@core/domain/trading/services';
import { OrderStatus, TradeSource } from '@persistence/entities';
import {
  OrderNotFoundError,
  OrderCannotBeCancelledError,
  AccountAccessDeniedForOrderError,
} from '@core/domain/trading/errors';
import { Decimal } from 'decimal.js';

describe('CancelOrderHandler', () => {
  let handler: CancelOrderHandler;
  let accountRepository: jest.Mocked<AccountRepository>;
  let movementRepository: jest.Mocked<AccountMovementRepository>;
  let validationService: jest.Mocked<OrderValidationService>;

  const mockPendingOrder = {
    id: 'ORD-00000001',
    accountId: 'ACC-00000001',
    transRefCode: 'TRX-REF-001',
    transStatus: OrderStatus.PENDING,
    tradeSource: TradeSource.INTERNAL,
    lastBizDate: new Date('2024-01-15'),
    quantity: new Decimal(100),
    fPrice: new Decimal(10.5),
    fAmount: new Decimal(1050),
    createdAt: new Date('2024-01-15'),
  };

  const mockCancelledOrder = {
    ...mockPendingOrder,
    transStatus: OrderStatus.CANCELLED,
    updatedAt: new Date(),
  };

  beforeEach(() => {
    accountRepository = {
      findById: jest.fn(),
      findByName: jest.fn(),
      findByAgent: jest.fn(),
      findByStatus: jest.fn(),
      findDefaultByUserId: jest.fn(),
      isOwnedByUser: jest.fn(),
      findByUserIdWithPortfolios: jest.fn(),
      findAll: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      softDelete: jest.fn(),
    } as jest.Mocked<AccountRepository>;

    movementRepository = {
      findById: jest.fn(),
      findByTransRefCode: jest.fn(),
      findByAccount: jest.fn(),
      findByAccountWithFilters: jest.fn(),
      findOpenOrders: jest.fn(),
      findByAccountAndInstrument: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      updateStatus: jest.fn(),
    } as jest.Mocked<AccountMovementRepository>;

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
    } as jest.Mocked<OrderValidationService>;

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
        'adminuser',
        '192.168.1.1',
      );

      movementRepository.findById.mockResolvedValue(mockPendingOrder as any);
      accountRepository.isOwnedByUser.mockResolvedValue(true);
      validationService.canCancelOrder.mockReturnValue(true);
      movementRepository.updateStatus.mockResolvedValue(
        mockCancelledOrder as any,
      );

      // Act
      const result = await handler.execute(command);

      // Assert
      expect(result).toBeDefined();
      expect(result.orderId).toBe('ORD-00000001');
      expect(result.transRefCode).toBe('TRX-REF-001');
      expect(result.previousStatus).toBe(OrderStatus.PENDING);
      expect(result.currentStatus).toBe(OrderStatus.CANCELLED);
      expect(result.message).toContain('cancelled');
    });

    it('should transition status from PENDING to CANCELLED', async () => {
      // Arrange
      const command = new CancelOrderCommand(
        'ORD-00000001',
        'USR-00000001',
        'adminuser',
      );

      movementRepository.findById.mockResolvedValue(mockPendingOrder as any);
      accountRepository.isOwnedByUser.mockResolvedValue(true);
      validationService.canCancelOrder.mockReturnValue(true);
      movementRepository.updateStatus.mockResolvedValue(
        mockCancelledOrder as any,
      );

      // Act
      await handler.execute(command);

      // Assert
      expect(movementRepository.updateStatus).toHaveBeenCalledWith(
        'ORD-00000001',
        OrderStatus.CANCELLED,
        'adminuser',
        undefined,
      );
    });

    it('should transition status from NEW to CANCELLED', async () => {
      // Arrange
      const newOrder = {
        ...mockPendingOrder,
        transStatus: OrderStatus.NEW,
      };
      const command = new CancelOrderCommand(
        'ORD-00000001',
        'USR-00000001',
        'adminuser',
      );

      movementRepository.findById.mockResolvedValue(newOrder as any);
      accountRepository.isOwnedByUser.mockResolvedValue(true);
      validationService.canCancelOrder.mockReturnValue(true);
      movementRepository.updateStatus.mockResolvedValue(
        mockCancelledOrder as any,
      );

      // Act
      const result = await handler.execute(command);

      // Assert
      expect(result.previousStatus).toBe(OrderStatus.NEW);
      expect(result.currentStatus).toBe(OrderStatus.CANCELLED);
    });

    it('should transition status from PARTIAL_FILL to CANCELLED', async () => {
      // Arrange
      const partialFillOrder = {
        ...mockPendingOrder,
        transStatus: OrderStatus.PARTIAL_FILL,
      };
      const command = new CancelOrderCommand(
        'ORD-00000001',
        'USR-00000001',
        'adminuser',
      );

      movementRepository.findById.mockResolvedValue(partialFillOrder as any);
      accountRepository.isOwnedByUser.mockResolvedValue(true);
      validationService.canCancelOrder.mockReturnValue(true);
      movementRepository.updateStatus.mockResolvedValue(
        mockCancelledOrder as any,
      );

      // Act
      const result = await handler.execute(command);

      // Assert
      expect(result.previousStatus).toBe(OrderStatus.PARTIAL_FILL);
      expect(result.currentStatus).toBe(OrderStatus.CANCELLED);
    });

    it('should pass cancelledBy to updateStatus', async () => {
      // Arrange
      const command = new CancelOrderCommand(
        'ORD-00000001',
        'USR-00000001',
        'adminuser',
      );

      movementRepository.findById.mockResolvedValue(mockPendingOrder as any);
      accountRepository.isOwnedByUser.mockResolvedValue(true);
      validationService.canCancelOrder.mockReturnValue(true);
      movementRepository.updateStatus.mockResolvedValue(
        mockCancelledOrder as any,
      );

      // Act
      await handler.execute(command);

      // Assert
      expect(movementRepository.updateStatus).toHaveBeenCalledWith(
        'ORD-00000001',
        OrderStatus.CANCELLED,
        'adminuser',
        undefined,
      );
    });

    it('should pass cancelledIp to updateStatus when provided', async () => {
      // Arrange
      const command = new CancelOrderCommand(
        'ORD-00000001',
        'USR-00000001',
        'adminuser',
        '10.0.0.50',
      );

      movementRepository.findById.mockResolvedValue(mockPendingOrder as any);
      accountRepository.isOwnedByUser.mockResolvedValue(true);
      validationService.canCancelOrder.mockReturnValue(true);
      movementRepository.updateStatus.mockResolvedValue(
        mockCancelledOrder as any,
      );

      // Act
      await handler.execute(command);

      // Assert
      expect(movementRepository.updateStatus).toHaveBeenCalledWith(
        'ORD-00000001',
        OrderStatus.CANCELLED,
        'adminuser',
        '10.0.0.50',
      );
    });

    it('should handle cancellation without IP address', async () => {
      // Arrange
      const command = new CancelOrderCommand(
        'ORD-00000001',
        'USR-00000001',
        'adminuser',
        // No IP provided
      );

      movementRepository.findById.mockResolvedValue(mockPendingOrder as any);
      accountRepository.isOwnedByUser.mockResolvedValue(true);
      validationService.canCancelOrder.mockReturnValue(true);
      movementRepository.updateStatus.mockResolvedValue(
        mockCancelledOrder as any,
      );

      // Act
      const result = await handler.execute(command);

      // Assert
      expect(result).toBeDefined();
      expect(result.currentStatus).toBe(OrderStatus.CANCELLED);
    });

    it('should throw OrderNotFoundError when order not found', async () => {
      // Arrange
      const command = new CancelOrderCommand(
        'ORD-NONEXISTENT',
        'USR-00000001',
        'adminuser',
      );

      movementRepository.findById.mockResolvedValue(null);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(
        OrderNotFoundError,
      );
      expect(accountRepository.isOwnedByUser).not.toHaveBeenCalled();
      expect(movementRepository.updateStatus).not.toHaveBeenCalled();
    });

    it('should throw AccountAccessDeniedForOrderError when user does not own account', async () => {
      // Arrange
      const command = new CancelOrderCommand(
        'ORD-00000001',
        'USR-00000002', // Different user
        'adminuser',
      );

      movementRepository.findById.mockResolvedValue(mockPendingOrder as any);
      accountRepository.isOwnedByUser.mockResolvedValue(false);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(
        AccountAccessDeniedForOrderError,
      );
      expect(validationService.canCancelOrder).not.toHaveBeenCalled();
      expect(movementRepository.updateStatus).not.toHaveBeenCalled();
    });

    it('should throw OrderCannotBeCancelledError when status is FILLED', async () => {
      // Arrange
      const command = new CancelOrderCommand(
        'ORD-00000001',
        'USR-00000001',
        'adminuser',
      );

      const filledOrder = {
        ...mockPendingOrder,
        transStatus: OrderStatus.FILLED,
      };
      movementRepository.findById.mockResolvedValue(filledOrder as any);
      accountRepository.isOwnedByUser.mockResolvedValue(true);
      validationService.canCancelOrder.mockReturnValue(false);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(
        OrderCannotBeCancelledError,
      );
      expect(movementRepository.updateStatus).not.toHaveBeenCalled();
    });

    it('should throw OrderCannotBeCancelledError when status is already CANCELLED', async () => {
      // Arrange
      const command = new CancelOrderCommand(
        'ORD-00000001',
        'USR-00000001',
        'adminuser',
      );

      const cancelledOrder = {
        ...mockPendingOrder,
        transStatus: OrderStatus.CANCELLED,
      };
      movementRepository.findById.mockResolvedValue(cancelledOrder as any);
      accountRepository.isOwnedByUser.mockResolvedValue(true);
      validationService.canCancelOrder.mockReturnValue(false);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(
        OrderCannotBeCancelledError,
      );
      expect(movementRepository.updateStatus).not.toHaveBeenCalled();
    });

    it('should throw OrderCannotBeCancelledError when status is REJECTED', async () => {
      // Arrange
      const command = new CancelOrderCommand(
        'ORD-00000001',
        'USR-00000001',
        'adminuser',
      );

      const rejectedOrder = {
        ...mockPendingOrder,
        transStatus: OrderStatus.REJECTED,
      };
      movementRepository.findById.mockResolvedValue(rejectedOrder as any);
      accountRepository.isOwnedByUser.mockResolvedValue(true);
      validationService.canCancelOrder.mockReturnValue(false);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(
        OrderCannotBeCancelledError,
      );
      expect(movementRepository.updateStatus).not.toHaveBeenCalled();
    });

    it('should throw OrderCannotBeCancelledError when status is EXPIRED', async () => {
      // Arrange
      const command = new CancelOrderCommand(
        'ORD-00000001',
        'USR-00000001',
        'adminuser',
      );

      const expiredOrder = {
        ...mockPendingOrder,
        transStatus: OrderStatus.EXPIRED,
      };
      movementRepository.findById.mockResolvedValue(expiredOrder as any);
      accountRepository.isOwnedByUser.mockResolvedValue(true);
      validationService.canCancelOrder.mockReturnValue(false);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(
        OrderCannotBeCancelledError,
      );
      expect(movementRepository.updateStatus).not.toHaveBeenCalled();
    });

    it('should verify account access before checking cancellation eligibility', async () => {
      // Arrange
      const command = new CancelOrderCommand(
        'ORD-00000001',
        'USR-00000001',
        'adminuser',
      );

      movementRepository.findById.mockResolvedValue(mockPendingOrder as any);
      accountRepository.isOwnedByUser.mockResolvedValue(true);
      validationService.canCancelOrder.mockReturnValue(true);
      movementRepository.updateStatus.mockResolvedValue(
        mockCancelledOrder as any,
      );

      // Act
      await handler.execute(command);

      // Assert - verify the order of calls
      expect(movementRepository.findById).toHaveBeenCalledWith('ORD-00000001');
      expect(accountRepository.isOwnedByUser).toHaveBeenCalledWith(
        'ACC-00000001',
        'USR-00000001',
      );
      expect(validationService.canCancelOrder).toHaveBeenCalledWith(
        OrderStatus.PENDING,
      );
    });

    it('should return correct result structure', async () => {
      // Arrange
      const command = new CancelOrderCommand(
        'ORD-00000001',
        'USR-00000001',
        'adminuser',
        '192.168.1.1',
      );

      movementRepository.findById.mockResolvedValue(mockPendingOrder as any);
      accountRepository.isOwnedByUser.mockResolvedValue(true);
      validationService.canCancelOrder.mockReturnValue(true);
      movementRepository.updateStatus.mockResolvedValue(
        mockCancelledOrder as any,
      );

      // Act
      const result = await handler.execute(command);

      // Assert
      expect(result).toEqual({
        orderId: 'ORD-00000001',
        transRefCode: 'TRX-REF-001',
        previousStatus: OrderStatus.PENDING,
        currentStatus: OrderStatus.CANCELLED,
        message: 'Order cancelled successfully',
      });
    });
  });
});
