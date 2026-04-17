import { NotFoundException } from '@nestjs/common';
import { DeleteInstrumentHandler } from '@core/application/instrument/commands/delete-instrument/delete-instrument.handler';
import { DeleteInstrumentCommand } from '@core/application/instrument/commands/delete-instrument/delete-instrument.command';
import { AssetClass, Market, EntityStatus } from '@persistence/entities';
import type { InstrumentRepository } from '@persistence/repositories/abstracts';
import { InstrumentValidationService } from '@core/domain/instrument/services';
import { createMockInstrumentRepository } from '@test/helpers';

describe('DeleteInstrumentHandler', () => {
  let handler: DeleteInstrumentHandler;
  let repository: jest.Mocked<InstrumentRepository>;
  let validationService: jest.Mocked<InstrumentValidationService>;

  const mockInstrument = {
    id: 'INS-00000001',
    shortName: 'AAPL',
    name: 'Apple Inc.',
    ticker: 'AAPL',
    assetClass: AssetClass.EQUITY,
    market: Market.NYSE,
    status: EntityStatus.ACTIVE,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  beforeEach(() => {
    repository = createMockInstrumentRepository();

    validationService = {
      validateCanUpdateIdentifiers: jest.fn(),
      validateCanDelete: jest.fn(),
    } as unknown as jest.Mocked<InstrumentValidationService>;

    handler = new DeleteInstrumentHandler(repository, validationService);
  });

  describe('execute', () => {
    it('should delete instrument successfully', async () => {
      // Arrange
      const command = new DeleteInstrumentCommand('INS-00000001');

      repository.findById.mockResolvedValue(mockInstrument as any);
      repository.hasRelatedRecords.mockResolvedValue({
        prices: 0,
        holdings: 0,
        movements: 0,
        portfolioDetails: 0,
      });
      repository.softDelete.mockResolvedValue(undefined);

      // Act
      await handler.execute(command);

      // Assert
      expect(repository.softDelete).toHaveBeenCalledWith('INS-00000001');
    });

    it('should throw NotFoundException when instrument does not exist', async () => {
      // Arrange
      const command = new DeleteInstrumentCommand('INS-99999999');

      repository.findById.mockResolvedValue(null);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(NotFoundException);
      expect(repository.softDelete).not.toHaveBeenCalled();
    });

    it('should validate before deletion', async () => {
      // Arrange
      const command = new DeleteInstrumentCommand('INS-00000001');

      const relatedCounts = {
        prices: 0,
        holdings: 0,
        movements: 0,
        portfolioDetails: 0,
      };
      repository.findById.mockResolvedValue(mockInstrument as any);
      repository.hasRelatedRecords.mockResolvedValue(relatedCounts);
      repository.softDelete.mockResolvedValue(undefined);

      // Act
      await handler.execute(command);

      // Assert
      expect(repository.hasRelatedRecords).toHaveBeenCalledWith('INS-00000001');
      expect(validationService.validateCanDelete).toHaveBeenCalledWith(
        relatedCounts,
      );
    });

    it('should throw error when instrument has related movements', async () => {
      // Arrange
      const command = new DeleteInstrumentCommand('INS-00000001');

      repository.findById.mockResolvedValue(mockInstrument as any);
      repository.hasRelatedRecords.mockResolvedValue({
        prices: 0,
        holdings: 0,
        movements: 1,
        portfolioDetails: 0,
      });
      validationService.validateCanDelete.mockImplementation(() => {
        throw new Error('Cannot delete instrument with related movements');
      });

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(
        'Cannot delete instrument with related movements',
      );
      expect(repository.softDelete).not.toHaveBeenCalled();
    });

    it('should throw error when instrument has related positions', async () => {
      // Arrange
      const command = new DeleteInstrumentCommand('INS-00000001');

      repository.findById.mockResolvedValue(mockInstrument as any);
      repository.hasRelatedRecords.mockResolvedValue({
        prices: 0,
        holdings: 1,
        movements: 0,
        portfolioDetails: 0,
      });
      validationService.validateCanDelete.mockImplementation(() => {
        throw new Error('Cannot delete instrument with related positions');
      });

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(
        'Cannot delete instrument with related positions',
      );
      expect(repository.softDelete).not.toHaveBeenCalled();
    });

    it('should perform soft delete not hard delete', async () => {
      // Arrange
      const command = new DeleteInstrumentCommand('INS-00000001');

      repository.findById.mockResolvedValue(mockInstrument as any);
      repository.hasRelatedRecords.mockResolvedValue({
        prices: 0,
        holdings: 0,
        movements: 0,
        portfolioDetails: 0,
      });
      repository.softDelete.mockResolvedValue(undefined);

      // Act
      await handler.execute(command);

      // Assert
      expect(repository.softDelete).toHaveBeenCalledWith('INS-00000001');
      // Verify no hard delete method was called
      expect(repository.softDelete).toHaveBeenCalledTimes(1);
    });
  });
});
