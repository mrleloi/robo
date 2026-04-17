import { NotFoundException } from '@nestjs/common';
import { UpdateInstrumentHandler } from '@core/application/instrument/commands/update-instrument/update-instrument.handler';
import { UpdateInstrumentCommand } from '@core/application/instrument/commands/update-instrument/update-instrument.command';
import {
  AssetClass,
  Market,
  RiskLevel,
  EntityStatus,
} from '@persistence/entities';
import type { InstrumentRepository } from '@persistence/repositories/abstracts';
import { InstrumentValidationService } from '@core/domain/instrument/services';
import { createMockInstrumentRepository } from '@test/helpers';

describe('UpdateInstrumentHandler', () => {
  let handler: UpdateInstrumentHandler;
  let repository: jest.Mocked<InstrumentRepository>;
  let validationService: jest.Mocked<InstrumentValidationService>;

  const mockInstrument = {
    id: 'INS-00000001',
    shortName: 'AAPL',
    name: 'Apple Inc.',
    ticker: 'AAPL',
    isin: 'US0378331005',
    currency: 'USD',
    assetClass: AssetClass.EQUITY,
    market: Market.NYSE,
    riskLevel: RiskLevel.MEDIUM,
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

    handler = new UpdateInstrumentHandler(repository, validationService);
  });

  describe('execute', () => {
    it('should update instrument successfully', async () => {
      // Arrange
      const command = new UpdateInstrumentCommand(
        'INS-00000001',
        'AAPL-Updated',
        'Apple Inc. Updated',
      );

      const updatedInstrument = {
        ...mockInstrument,
        shortName: 'AAPL-Updated',
        name: 'Apple Inc. Updated',
      };

      repository.findById.mockResolvedValue(mockInstrument as any);
      repository.update.mockResolvedValue(updatedInstrument as any);

      // Act
      const result = await handler.execute(command);

      // Assert
      expect(result.shortName).toBe('AAPL-Updated');
      expect(result.name).toBe('Apple Inc. Updated');
    });

    it('should throw NotFoundException when instrument does not exist', async () => {
      // Arrange
      const command = new UpdateInstrumentCommand(
        'INS-99999999',
        'Updated Name',
      );

      repository.findById.mockResolvedValue(null);

      // Act & Assert
      await expect(handler.execute(command)).rejects.toThrow(NotFoundException);
    });

    it('should validate identifier changes when ticker is modified', async () => {
      // Arrange
      const command = new UpdateInstrumentCommand(
        'INS-00000001',
        undefined,
        undefined,
        'NEW-TICKER', // Changed ticker
      );

      repository.findById.mockResolvedValue(mockInstrument as any);
      repository.hasRelatedRecords.mockResolvedValue({
        prices: 0,
        holdings: 0,
        movements: 1,
        portfolioDetails: 0,
      });
      repository.update.mockResolvedValue({
        ...mockInstrument,
        ticker: 'NEW-TICKER',
      } as any);

      // Act
      await handler.execute(command);

      // Assert
      expect(repository.hasRelatedRecords).toHaveBeenCalledWith('INS-00000001');
      expect(
        validationService.validateCanUpdateIdentifiers,
      ).toHaveBeenCalledWith('AAPL', 'NEW-TICKER', 'US0378331005', undefined, {
        prices: 0,
        holdings: 0,
        movements: 1,
        portfolioDetails: 0,
      });
    });

    it('should validate identifier changes when ISIN is modified', async () => {
      // Arrange
      const command = new UpdateInstrumentCommand(
        'INS-00000001',
        undefined,
        undefined,
        undefined,
        'NEW-ISIN', // Changed ISIN
      );

      repository.findById.mockResolvedValue(mockInstrument as any);
      repository.hasRelatedRecords.mockResolvedValue({
        prices: 0,
        holdings: 1,
        movements: 0,
        portfolioDetails: 0,
      });
      repository.update.mockResolvedValue({
        ...mockInstrument,
        isin: 'NEW-ISIN',
      } as any);

      // Act
      await handler.execute(command);

      // Assert
      expect(repository.hasRelatedRecords).toHaveBeenCalledWith('INS-00000001');
      expect(validationService.validateCanUpdateIdentifiers).toHaveBeenCalled();
    });

    it('should not validate identifiers when they are not changed', async () => {
      // Arrange
      const command = new UpdateInstrumentCommand(
        'INS-00000001',
        'New Short Name',
        'New Name',
      );

      repository.findById.mockResolvedValue(mockInstrument as any);
      repository.update.mockResolvedValue({
        ...mockInstrument,
        shortName: 'New Short Name',
        name: 'New Name',
      } as any);

      // Act
      await handler.execute(command);

      // Assert
      expect(repository.hasRelatedRecords).not.toHaveBeenCalled();
      expect(
        validationService.validateCanUpdateIdentifiers,
      ).not.toHaveBeenCalled();
    });

    it('should only update provided fields', async () => {
      // Arrange
      const command = new UpdateInstrumentCommand(
        'INS-00000001',
        undefined, // shortName not provided
        'Updated Name Only',
      );

      repository.findById.mockResolvedValue(mockInstrument as any);
      repository.update.mockResolvedValue({
        ...mockInstrument,
        name: 'Updated Name Only',
      } as any);

      // Act
      await handler.execute(command);

      // Assert
      expect(repository.update).toHaveBeenCalledWith('INS-00000001', {
        name: 'Updated Name Only',
      });
    });

    it('should update status correctly', async () => {
      // Arrange
      const command = new UpdateInstrumentCommand(
        'INS-00000001',
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        EntityStatus.INACTIVE,
      );

      repository.findById.mockResolvedValue(mockInstrument as any);
      repository.update.mockResolvedValue({
        ...mockInstrument,
        status: EntityStatus.INACTIVE,
      } as any);

      // Act
      const result = await handler.execute(command);

      // Assert
      expect(result.status).toBe(EntityStatus.INACTIVE);
    });
  });
});
