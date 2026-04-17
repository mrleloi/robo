import {
  InstrumentValidationService,
  RelatedRecordCounts,
} from '@core/domain/instrument/services/instrument-validation.service';
import { InstrumentInUseError } from '@core/domain/instrument/errors';

describe('InstrumentValidationService', () => {
  let service: InstrumentValidationService;

  beforeEach(() => {
    service = new InstrumentValidationService();
  });

  describe('validateCanDelete', () => {
    it('should not throw when no related records exist', () => {
      const counts: RelatedRecordCounts = {
        prices: 0,
        holdings: 0,
        movements: 0,
        portfolioDetails: 0,
      };

      expect(() => service.validateCanDelete(counts)).not.toThrow();
    });

    it('should throw when instrument has holdings', () => {
      const counts: RelatedRecordCounts = {
        prices: 0,
        holdings: 5,
        movements: 0,
        portfolioDetails: 0,
      };

      expect(() => service.validateCanDelete(counts)).toThrow(
        InstrumentInUseError,
      );
      expect(() => service.validateCanDelete(counts)).toThrow(
        'Cannot delete instrument. It is referenced by: 5 holding(s)',
      );
    });

    it('should throw when instrument has portfolio details', () => {
      const counts: RelatedRecordCounts = {
        prices: 0,
        holdings: 0,
        movements: 0,
        portfolioDetails: 3,
      };

      expect(() => service.validateCanDelete(counts)).toThrow(
        InstrumentInUseError,
      );
      expect(() => service.validateCanDelete(counts)).toThrow(
        'Cannot delete instrument. It is referenced by: 3 portfolio(s)',
      );
    });

    it('should throw when instrument has movements', () => {
      const counts: RelatedRecordCounts = {
        prices: 0,
        holdings: 0,
        movements: 7,
        portfolioDetails: 0,
      };

      expect(() => service.validateCanDelete(counts)).toThrow(
        InstrumentInUseError,
      );
      expect(() => service.validateCanDelete(counts)).toThrow(
        'Cannot delete instrument. It is referenced by: 7 movement(s)',
      );
    });

    it('should list all references when multiple types exist', () => {
      const counts: RelatedRecordCounts = {
        prices: 0,
        holdings: 2,
        movements: 3,
        portfolioDetails: 1,
      };

      expect(() => service.validateCanDelete(counts)).toThrow(
        InstrumentInUseError,
      );
      expect(() => service.validateCanDelete(counts)).toThrow(
        'Cannot delete instrument. It is referenced by: 2 holding(s), 1 portfolio(s), 3 movement(s)',
      );
    });

    it('should not consider prices as blocking delete', () => {
      const counts: RelatedRecordCounts = {
        prices: 100,
        holdings: 0,
        movements: 0,
        portfolioDetails: 0,
      };

      expect(() => service.validateCanDelete(counts)).not.toThrow();
    });
  });

  describe('validateCanUpdateIdentifiers', () => {
    it('should not throw when identifiers are not changing', () => {
      const counts: RelatedRecordCounts = {
        prices: 10,
        holdings: 5,
        movements: 3,
        portfolioDetails: 2,
      };

      expect(() =>
        service.validateCanUpdateIdentifiers(
          'OLD_TICKER',
          'OLD_TICKER',
          'OLD_ISIN',
          'OLD_ISIN',
          counts,
        ),
      ).not.toThrow();
    });

    it('should not throw when identifiers are undefined (no change requested)', () => {
      const counts: RelatedRecordCounts = {
        prices: 10,
        holdings: 5,
        movements: 3,
        portfolioDetails: 2,
      };

      expect(() =>
        service.validateCanUpdateIdentifiers(
          'OLD_TICKER',
          undefined,
          'OLD_ISIN',
          undefined,
          counts,
        ),
      ).not.toThrow();
    });

    it('should not throw when no related records exist and identifiers are changing', () => {
      const counts: RelatedRecordCounts = {
        prices: 0,
        holdings: 0,
        movements: 0,
        portfolioDetails: 0,
      };

      expect(() =>
        service.validateCanUpdateIdentifiers(
          'OLD_TICKER',
          'NEW_TICKER',
          'OLD_ISIN',
          'NEW_ISIN',
          counts,
        ),
      ).not.toThrow();
    });

    it('should throw when changing ticker with related records', () => {
      const counts: RelatedRecordCounts = {
        prices: 0,
        holdings: 5,
        movements: 0,
        portfolioDetails: 0,
      };

      expect(() =>
        service.validateCanUpdateIdentifiers(
          'OLD_TICKER',
          'NEW_TICKER',
          'OLD_ISIN',
          undefined,
          counts,
        ),
      ).toThrow(InstrumentInUseError);
      expect(() =>
        service.validateCanUpdateIdentifiers(
          'OLD_TICKER',
          'NEW_TICKER',
          'OLD_ISIN',
          undefined,
          counts,
        ),
      ).toThrow('Cannot modify ticker');
    });

    it('should throw when changing ISIN with related records', () => {
      const counts: RelatedRecordCounts = {
        prices: 0,
        holdings: 0,
        movements: 0,
        portfolioDetails: 3,
      };

      expect(() =>
        service.validateCanUpdateIdentifiers(
          'OLD_TICKER',
          undefined,
          'OLD_ISIN',
          'NEW_ISIN',
          counts,
        ),
      ).toThrow(InstrumentInUseError);
      expect(() =>
        service.validateCanUpdateIdentifiers(
          'OLD_TICKER',
          undefined,
          'OLD_ISIN',
          'NEW_ISIN',
          counts,
        ),
      ).toThrow('Cannot modify ISIN');
    });

    it('should throw when changing both ticker and ISIN with related records', () => {
      const counts: RelatedRecordCounts = {
        prices: 0,
        holdings: 2,
        movements: 0,
        portfolioDetails: 0,
      };

      expect(() =>
        service.validateCanUpdateIdentifiers(
          'OLD_TICKER',
          'NEW_TICKER',
          'OLD_ISIN',
          'NEW_ISIN',
          counts,
        ),
      ).toThrow(InstrumentInUseError);
      expect(() =>
        service.validateCanUpdateIdentifiers(
          'OLD_TICKER',
          'NEW_TICKER',
          'OLD_ISIN',
          'NEW_ISIN',
          counts,
        ),
      ).toThrow('Cannot modify ticker/ISIN');
    });

    it('should list all reference types in error message', () => {
      const counts: RelatedRecordCounts = {
        prices: 10,
        holdings: 5,
        movements: 3,
        portfolioDetails: 2,
      };

      expect(() =>
        service.validateCanUpdateIdentifiers(
          'OLD_TICKER',
          'NEW_TICKER',
          null,
          undefined,
          counts,
        ),
      ).toThrow('10 price(s), 5 holding(s), 3 movement(s), 2 portfolio(s)');
    });

    it('should allow changing ticker from null', () => {
      const counts: RelatedRecordCounts = {
        prices: 0,
        holdings: 0,
        movements: 0,
        portfolioDetails: 0,
      };

      expect(() =>
        service.validateCanUpdateIdentifiers(
          null,
          'NEW_TICKER',
          'OLD_ISIN',
          undefined,
          counts,
        ),
      ).not.toThrow();
    });

    it('should consider prices when blocking identifier updates', () => {
      const counts: RelatedRecordCounts = {
        prices: 100,
        holdings: 0,
        movements: 0,
        portfolioDetails: 0,
      };

      expect(() =>
        service.validateCanUpdateIdentifiers(
          'OLD_TICKER',
          'NEW_TICKER',
          null,
          undefined,
          counts,
        ),
      ).toThrow(InstrumentInUseError);
    });
  });
});
