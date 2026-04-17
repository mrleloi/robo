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

    it('should throw when holdings exist', () => {
      const counts: RelatedRecordCounts = {
        prices: 0,
        holdings: 5,
        movements: 0,
        portfolioDetails: 0,
      };

      expect(() => service.validateCanDelete(counts)).toThrow(
        InstrumentInUseError,
      );
      expect(() => service.validateCanDelete(counts)).toThrow(/5 holding\(s\)/);
    });

    it('should throw when portfolio details exist', () => {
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
        /3 portfolio\(s\)/,
      );
    });

    it('should throw when movements exist', () => {
      const counts: RelatedRecordCounts = {
        prices: 0,
        holdings: 0,
        movements: 10,
        portfolioDetails: 0,
      };

      expect(() => service.validateCanDelete(counts)).toThrow(
        InstrumentInUseError,
      );
      expect(() => service.validateCanDelete(counts)).toThrow(
        /10 movement\(s\)/,
      );
    });

    it('should include all references in error message', () => {
      const counts: RelatedRecordCounts = {
        prices: 0,
        holdings: 2,
        movements: 3,
        portfolioDetails: 1,
      };

      try {
        service.validateCanDelete(counts);
        fail('Expected error to be thrown');
      } catch (error) {
        expect(error).toBeInstanceOf(InstrumentInUseError);
        expect(error.message).toContain('2 holding(s)');
        expect(error.message).toContain('3 movement(s)');
        expect(error.message).toContain('1 portfolio(s)');
      }
    });

    it('should not consider prices for delete validation', () => {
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
          'AAPL',
          'AAPL', // Same ticker
          'US0378331005',
          'US0378331005', // Same ISIN
          counts,
        ),
      ).not.toThrow();
    });

    it('should not throw when identifiers undefined (not changing)', () => {
      const counts: RelatedRecordCounts = {
        prices: 10,
        holdings: 5,
        movements: 3,
        portfolioDetails: 2,
      };

      expect(() =>
        service.validateCanUpdateIdentifiers(
          'AAPL',
          undefined, // Not changing
          'US0378331005',
          undefined, // Not changing
          counts,
        ),
      ).not.toThrow();
    });

    it('should not throw when no related records and ticker changes', () => {
      const counts: RelatedRecordCounts = {
        prices: 0,
        holdings: 0,
        movements: 0,
        portfolioDetails: 0,
      };

      expect(() =>
        service.validateCanUpdateIdentifiers(
          'AAPL',
          'GOOG', // Changing
          null,
          undefined,
          counts,
        ),
      ).not.toThrow();
    });

    it('should throw when ticker changes with related records', () => {
      const counts: RelatedRecordCounts = {
        prices: 5,
        holdings: 0,
        movements: 0,
        portfolioDetails: 0,
      };

      expect(() =>
        service.validateCanUpdateIdentifiers(
          'AAPL',
          'GOOG', // Changing
          null,
          undefined,
          counts,
        ),
      ).toThrow(InstrumentInUseError);
      expect(() =>
        service.validateCanUpdateIdentifiers(
          'AAPL',
          'GOOG',
          null,
          undefined,
          counts,
        ),
      ).toThrow(/ticker/);
    });

    it('should throw when ISIN changes with related records', () => {
      const counts: RelatedRecordCounts = {
        prices: 0,
        holdings: 1,
        movements: 0,
        portfolioDetails: 0,
      };

      expect(() =>
        service.validateCanUpdateIdentifiers(
          null,
          undefined,
          'US0378331005',
          'US02079K3059', // Changing
          counts,
        ),
      ).toThrow(InstrumentInUseError);
      expect(() =>
        service.validateCanUpdateIdentifiers(
          null,
          undefined,
          'US0378331005',
          'US02079K3059',
          counts,
        ),
      ).toThrow(/ISIN/);
    });

    it('should throw when both ticker and ISIN change with related records', () => {
      const counts: RelatedRecordCounts = {
        prices: 1,
        holdings: 0,
        movements: 0,
        portfolioDetails: 0,
      };

      try {
        service.validateCanUpdateIdentifiers(
          'AAPL',
          'GOOG',
          'US0378331005',
          'US02079K3059',
          counts,
        );
        fail('Expected error to be thrown');
      } catch (error) {
        expect(error).toBeInstanceOf(InstrumentInUseError);
        expect(error.message).toContain('ticker');
        expect(error.message).toContain('ISIN');
      }
    });

    it('should include all reference types in error message', () => {
      const counts: RelatedRecordCounts = {
        prices: 2,
        holdings: 3,
        movements: 4,
        portfolioDetails: 5,
      };

      try {
        service.validateCanUpdateIdentifiers(
          'AAPL',
          'GOOG',
          null,
          undefined,
          counts,
        );
        fail('Expected error to be thrown');
      } catch (error) {
        expect(error).toBeInstanceOf(InstrumentInUseError);
        expect(error.message).toContain('2 price(s)');
        expect(error.message).toContain('3 holding(s)');
        expect(error.message).toContain('4 movement(s)');
        expect(error.message).toContain('5 portfolio(s)');
      }
    });

    it('should handle null old values correctly', () => {
      const counts: RelatedRecordCounts = {
        prices: 1,
        holdings: 0,
        movements: 0,
        portfolioDetails: 0,
      };

      // Changing from null to a value should be considered a change
      expect(() =>
        service.validateCanUpdateIdentifiers(
          null,
          'AAPL', // Changing from null to value
          null,
          undefined,
          counts,
        ),
      ).toThrow(InstrumentInUseError);
    });
  });
});
