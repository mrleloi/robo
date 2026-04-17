import { NotFoundException } from '@nestjs/common';
import { UpdateInstrumentHandler } from '@core/application/instrument/commands/update-instrument/update-instrument.handler';
import { UpdateInstrumentCommand } from '@core/application/instrument/commands/update-instrument/update-instrument.command';
import { TestBuilder } from '../../utils/test-builder';
import { RepositoryMockFactory } from '../../utils/repository-mock-factory';
import { InstrumentValidationService } from '@core/domain/instrument/services';
import { InstrumentInUseError } from '@core/domain/instrument/errors';

describe('UpdateInstrumentHandler', () => {
  let handler: UpdateInstrumentHandler;
  let instrumentRepository: any;
  let validationService: InstrumentValidationService;

  beforeEach(() => {
    instrumentRepository = {
      ...RepositoryMockFactory.createMockRepository(),
      findById: jest.fn(),
      update: jest.fn(),
      hasRelatedRecords: jest.fn(),
    };
    validationService = new InstrumentValidationService();
    handler = new UpdateInstrumentHandler(
      instrumentRepository,
      validationService,
    );
  });

  describe('execute', () => {
    it('should update instrument name successfully', async () => {
      const existingInstrument = TestBuilder.createInstrument({
        id: 'ins-123',
        shortName: 'AAPL',
        name: 'Old Name',
      });
      const updatedInstrument = TestBuilder.createInstrument({
        id: 'ins-123',
        shortName: 'AAPL',
        name: 'New Name',
      });

      instrumentRepository.findById.mockResolvedValue(existingInstrument);
      instrumentRepository.update.mockResolvedValue(updatedInstrument);

      const command = new UpdateInstrumentCommand(
        'ins-123',
        undefined,
        'New Name',
      );
      const result = await handler.execute(command);

      expect(instrumentRepository.update).toHaveBeenCalledWith('ins-123', {
        name: 'New Name',
      });
      expect(result.name).toBe('New Name');
    });

    it('should throw NotFoundException when instrument does not exist', async () => {
      instrumentRepository.findById.mockResolvedValue(null);

      const command = new UpdateInstrumentCommand(
        'non-existent',
        undefined,
        'New Name',
      );

      await expect(handler.execute(command)).rejects.toThrow(NotFoundException);
      expect(instrumentRepository.update).not.toHaveBeenCalled();
    });

    it('should allow ticker update when no related records', async () => {
      const existingInstrument = TestBuilder.createInstrument({
        id: 'ins-123',
        ticker: 'OLD',
        isin: 'US0378331005',
      });
      const updatedInstrument = TestBuilder.createInstrument({
        id: 'ins-123',
        ticker: 'NEW',
        isin: 'US0378331005',
      });

      instrumentRepository.findById.mockResolvedValue(existingInstrument);
      instrumentRepository.hasRelatedRecords.mockResolvedValue({
        prices: 0,
        holdings: 0,
        movements: 0,
        portfolioDetails: 0,
      });
      instrumentRepository.update.mockResolvedValue(updatedInstrument);

      const command = new UpdateInstrumentCommand(
        'ins-123',
        undefined,
        undefined,
        'NEW',
      );
      const result = await handler.execute(command);

      expect(result.ticker).toBe('NEW');
    });

    it('should throw error when updating ticker with related records', async () => {
      const existingInstrument = TestBuilder.createInstrument({
        id: 'ins-123',
        ticker: 'OLD',
        isin: 'US0378331005',
      });

      instrumentRepository.findById.mockResolvedValue(existingInstrument);
      instrumentRepository.hasRelatedRecords.mockResolvedValue({
        prices: 5,
        holdings: 0,
        movements: 0,
        portfolioDetails: 0,
      });

      const command = new UpdateInstrumentCommand(
        'ins-123',
        undefined,
        undefined,
        'NEW',
      );

      await expect(handler.execute(command)).rejects.toThrow(
        InstrumentInUseError,
      );
      expect(instrumentRepository.update).not.toHaveBeenCalled();
    });

    it('should not validate identifiers when ticker unchanged', async () => {
      const existingInstrument = TestBuilder.createInstrument({
        id: 'ins-123',
        ticker: 'AAPL',
        name: 'Old Name',
      });
      const updatedInstrument = TestBuilder.createInstrument({
        id: 'ins-123',
        ticker: 'AAPL',
        name: 'New Name',
      });

      instrumentRepository.findById.mockResolvedValue(existingInstrument);
      instrumentRepository.update.mockResolvedValue(updatedInstrument);

      const command = new UpdateInstrumentCommand(
        'ins-123',
        undefined,
        'New Name',
      );
      await handler.execute(command);

      expect(instrumentRepository.hasRelatedRecords).not.toHaveBeenCalled();
    });

    it('should update multiple fields at once', async () => {
      const existingInstrument = TestBuilder.createInstrument({
        id: 'ins-123',
        shortName: 'OLD',
        name: 'Old Name',
        currency: 'USD',
      });
      const updatedInstrument = TestBuilder.createInstrument({
        id: 'ins-123',
        shortName: 'NEW',
        name: 'New Name',
        currency: 'EUR',
      });

      instrumentRepository.findById.mockResolvedValue(existingInstrument);
      instrumentRepository.update.mockResolvedValue(updatedInstrument);

      const command = new UpdateInstrumentCommand(
        'ins-123',
        'NEW',
        'New Name',
        undefined,
        undefined,
        'EUR',
      );
      await handler.execute(command);

      expect(instrumentRepository.update).toHaveBeenCalledWith('ins-123', {
        shortName: 'NEW',
        name: 'New Name',
        currency: 'EUR',
      });
    });
  });
});
