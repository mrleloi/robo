import { NotFoundException } from '@nestjs/common';
import { DeleteInstrumentHandler } from '@core/application/instrument/commands/delete-instrument/delete-instrument.handler';
import { DeleteInstrumentCommand } from '@core/application/instrument/commands/delete-instrument/delete-instrument.command';
import { TestBuilder } from '../../utils/test-builder';
import { RepositoryMockFactory } from '../../utils/repository-mock-factory';
import { InstrumentValidationService } from '@core/domain/instrument/services';
import { InstrumentInUseError } from '@core/domain/instrument/errors';

describe('DeleteInstrumentHandler', () => {
  let handler: DeleteInstrumentHandler;
  let instrumentRepository: any;
  let validationService: InstrumentValidationService;

  beforeEach(() => {
    instrumentRepository = {
      ...RepositoryMockFactory.createMockRepository(),
      findById: jest.fn(),
      softDelete: jest.fn(),
      hasRelatedRecords: jest.fn(),
    };
    validationService = new InstrumentValidationService();
    handler = new DeleteInstrumentHandler(
      instrumentRepository,
      validationService,
    );
  });

  describe('execute', () => {
    it('should delete instrument when no related records', async () => {
      const existingInstrument = TestBuilder.createInstrument({
        id: 'ins-123',
      });

      instrumentRepository.findById.mockResolvedValue(existingInstrument);
      instrumentRepository.hasRelatedRecords.mockResolvedValue({
        prices: 0,
        holdings: 0,
        movements: 0,
        portfolioDetails: 0,
      });
      instrumentRepository.softDelete.mockResolvedValue(undefined);

      const command = new DeleteInstrumentCommand('ins-123');
      await handler.execute(command);

      expect(instrumentRepository.findById).toHaveBeenCalledWith('ins-123');
      expect(instrumentRepository.hasRelatedRecords).toHaveBeenCalledWith(
        'ins-123',
      );
      expect(instrumentRepository.softDelete).toHaveBeenCalledWith('ins-123');
    });

    it('should throw NotFoundException when instrument does not exist', async () => {
      instrumentRepository.findById.mockResolvedValue(null);

      const command = new DeleteInstrumentCommand('non-existent');

      await expect(handler.execute(command)).rejects.toThrow(NotFoundException);
      expect(instrumentRepository.softDelete).not.toHaveBeenCalled();
    });

    it('should throw InstrumentInUseError when instrument has holdings', async () => {
      const existingInstrument = TestBuilder.createInstrument({
        id: 'ins-123',
      });

      instrumentRepository.findById.mockResolvedValue(existingInstrument);
      instrumentRepository.hasRelatedRecords.mockResolvedValue({
        prices: 0,
        holdings: 5,
        movements: 0,
        portfolioDetails: 0,
      });

      const command = new DeleteInstrumentCommand('ins-123');

      await expect(handler.execute(command)).rejects.toThrow(
        InstrumentInUseError,
      );
      expect(instrumentRepository.softDelete).not.toHaveBeenCalled();
    });

    it('should throw InstrumentInUseError when instrument has portfolio details', async () => {
      const existingInstrument = TestBuilder.createInstrument({
        id: 'ins-123',
      });

      instrumentRepository.findById.mockResolvedValue(existingInstrument);
      instrumentRepository.hasRelatedRecords.mockResolvedValue({
        prices: 0,
        holdings: 0,
        movements: 0,
        portfolioDetails: 3,
      });

      const command = new DeleteInstrumentCommand('ins-123');

      await expect(handler.execute(command)).rejects.toThrow(
        InstrumentInUseError,
      );
    });

    it('should throw InstrumentInUseError when instrument has movements', async () => {
      const existingInstrument = TestBuilder.createInstrument({
        id: 'ins-123',
      });

      instrumentRepository.findById.mockResolvedValue(existingInstrument);
      instrumentRepository.hasRelatedRecords.mockResolvedValue({
        prices: 0,
        holdings: 0,
        movements: 10,
        portfolioDetails: 0,
      });

      const command = new DeleteInstrumentCommand('ins-123');

      await expect(handler.execute(command)).rejects.toThrow(
        InstrumentInUseError,
      );
    });

    it('should allow deletion when only prices exist (prices are ok to delete)', async () => {
      const existingInstrument = TestBuilder.createInstrument({
        id: 'ins-123',
      });

      instrumentRepository.findById.mockResolvedValue(existingInstrument);
      instrumentRepository.hasRelatedRecords.mockResolvedValue({
        prices: 100, // prices don't block deletion
        holdings: 0,
        movements: 0,
        portfolioDetails: 0,
      });
      instrumentRepository.softDelete.mockResolvedValue(undefined);

      const command = new DeleteInstrumentCommand('ins-123');
      await handler.execute(command);

      expect(instrumentRepository.softDelete).toHaveBeenCalledWith('ins-123');
    });
  });
});
