import {
  InstrumentValidationService,
  RelatedRecordCounts,
} from './instrument-validation.service';
import { InstrumentInUseError } from '../errors';

describe('InstrumentValidationService', () => {
  let service: InstrumentValidationService;

  beforeEach(() => {
    service = new InstrumentValidationService();
  });

  describe('validateCanDelete', () => {
    const createCounts = (
      overrides: Partial<RelatedRecordCounts> = {},
    ): RelatedRecordCounts => ({
      prices: 0,
      holdings: 0,
      movements: 0,
      portfolioDetails: 0,
      ...overrides,
    });

    describe('when instrument has no references', () => {
      it('should not throw when all counts are zero', () => {
        const counts = createCounts();
        expect(() => service.validateCanDelete(counts)).not.toThrow();
      });

      it('should not throw when only prices exist (prices are allowed for deletion)', () => {
        const counts = createCounts({ prices: 5 });
        expect(() => service.validateCanDelete(counts)).not.toThrow();
      });
    });

    describe('when instrument has holdings', () => {
      it('should throw InstrumentInUseError', () => {
        const counts = createCounts({ holdings: 3 });
        expect(() => service.validateCanDelete(counts)).toThrow(
          InstrumentInUseError,
        );
      });

      it('should include holdings count in error message', () => {
        const counts = createCounts({ holdings: 3 });
        expect(() => service.validateCanDelete(counts)).toThrow(
          /3 holding\(s\)/,
        );
      });
    });

    describe('when instrument has portfolio details', () => {
      it('should throw InstrumentInUseError', () => {
        const counts = createCounts({ portfolioDetails: 2 });
        expect(() => service.validateCanDelete(counts)).toThrow(
          InstrumentInUseError,
        );
      });

      it('should include portfolio count in error message', () => {
        const counts = createCounts({ portfolioDetails: 2 });
        expect(() => service.validateCanDelete(counts)).toThrow(
          /2 portfolio\(s\)/,
        );
      });
    });

    describe('when instrument has movements', () => {
      it('should throw InstrumentInUseError', () => {
        const counts = createCounts({ movements: 5 });
        expect(() => service.validateCanDelete(counts)).toThrow(
          InstrumentInUseError,
        );
      });

      it('should include movements count in error message', () => {
        const counts = createCounts({ movements: 5 });
        expect(() => service.validateCanDelete(counts)).toThrow(
          /5 movement\(s\)/,
        );
      });
    });

    describe('when instrument has multiple references', () => {
      it('should throw InstrumentInUseError with all references', () => {
        const counts = createCounts({
          holdings: 2,
          portfolioDetails: 3,
          movements: 4,
        });
        expect(() => service.validateCanDelete(counts)).toThrow(
          InstrumentInUseError,
        );
      });

      it('should include all reference types in error message', () => {
        const counts = createCounts({
          holdings: 2,
          portfolioDetails: 3,
          movements: 4,
        });
        try {
          service.validateCanDelete(counts);
          fail('Expected InstrumentInUseError to be thrown');
        } catch (error) {
          expect(error).toBeInstanceOf(InstrumentInUseError);
          expect((error as InstrumentInUseError).message).toContain(
            '2 holding(s)',
          );
          expect((error as InstrumentInUseError).message).toContain(
            '3 portfolio(s)',
          );
          expect((error as InstrumentInUseError).message).toContain(
            '4 movement(s)',
          );
        }
      });
    });
  });

  describe('validateCanUpdateIdentifiers', () => {
    const createCounts = (
      overrides: Partial<RelatedRecordCounts> = {},
    ): RelatedRecordCounts => ({
      prices: 0,
      holdings: 0,
      movements: 0,
      portfolioDetails: 0,
      ...overrides,
    });

    describe('when no identifiers are changing', () => {
      it('should not throw when ticker is undefined', () => {
        const counts = createCounts({ holdings: 5 });
        expect(() =>
          service.validateCanUpdateIdentifiers(
            'OLD',
            undefined,
            'ISIN123',
            undefined,
            counts,
          ),
        ).not.toThrow();
      });

      it('should not throw when ticker is same as old value', () => {
        const counts = createCounts({ holdings: 5 });
        expect(() =>
          service.validateCanUpdateIdentifiers(
            'TICKER',
            'TICKER',
            'ISIN123',
            'ISIN123',
            counts,
          ),
        ).not.toThrow();
      });

      it('should not throw when both old and new values are null', () => {
        const counts = createCounts({ holdings: 5 });
        expect(() =>
          service.validateCanUpdateIdentifiers(
            null,
            undefined,
            null,
            undefined,
            counts,
          ),
        ).not.toThrow();
      });
    });

    describe('when identifiers are changing but no related records', () => {
      it('should not throw when changing ticker with no related records', () => {
        const counts = createCounts();
        expect(() =>
          service.validateCanUpdateIdentifiers(
            'OLD_TICKER',
            'NEW_TICKER',
            'ISIN123',
            undefined,
            counts,
          ),
        ).not.toThrow();
      });

      it('should not throw when changing ISIN with no related records', () => {
        const counts = createCounts();
        expect(() =>
          service.validateCanUpdateIdentifiers(
            'TICKER',
            undefined,
            'OLD_ISIN',
            'NEW_ISIN',
            counts,
          ),
        ).not.toThrow();
      });

      it('should not throw when changing both ticker and ISIN with no related records', () => {
        const counts = createCounts();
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
    });

    describe('when ticker is changing and instrument has related records', () => {
      it('should throw InstrumentInUseError when there are prices', () => {
        const counts = createCounts({ prices: 10 });
        expect(() =>
          service.validateCanUpdateIdentifiers(
            'OLD_TICKER',
            'NEW_TICKER',
            'ISIN123',
            undefined,
            counts,
          ),
        ).toThrow(InstrumentInUseError);
      });

      it('should throw InstrumentInUseError when there are holdings', () => {
        const counts = createCounts({ holdings: 3 });
        expect(() =>
          service.validateCanUpdateIdentifiers(
            'OLD_TICKER',
            'NEW_TICKER',
            'ISIN123',
            undefined,
            counts,
          ),
        ).toThrow(InstrumentInUseError);
      });

      it('should throw InstrumentInUseError when there are movements', () => {
        const counts = createCounts({ movements: 5 });
        expect(() =>
          service.validateCanUpdateIdentifiers(
            'OLD_TICKER',
            'NEW_TICKER',
            'ISIN123',
            undefined,
            counts,
          ),
        ).toThrow(InstrumentInUseError);
      });

      it('should throw InstrumentInUseError when there are portfolio details', () => {
        const counts = createCounts({ portfolioDetails: 2 });
        expect(() =>
          service.validateCanUpdateIdentifiers(
            'OLD_TICKER',
            'NEW_TICKER',
            'ISIN123',
            undefined,
            counts,
          ),
        ).toThrow(InstrumentInUseError);
      });

      it('should include ticker in error message', () => {
        const counts = createCounts({ prices: 10 });
        expect(() =>
          service.validateCanUpdateIdentifiers(
            'OLD_TICKER',
            'NEW_TICKER',
            'ISIN123',
            undefined,
            counts,
          ),
        ).toThrow(/ticker/);
      });
    });

    describe('when ISIN is changing and instrument has related records', () => {
      it('should throw InstrumentInUseError', () => {
        const counts = createCounts({ holdings: 3 });
        expect(() =>
          service.validateCanUpdateIdentifiers(
            'TICKER',
            undefined,
            'OLD_ISIN',
            'NEW_ISIN',
            counts,
          ),
        ).toThrow(InstrumentInUseError);
      });

      it('should include ISIN in error message', () => {
        const counts = createCounts({ holdings: 3 });
        expect(() =>
          service.validateCanUpdateIdentifiers(
            'TICKER',
            undefined,
            'OLD_ISIN',
            'NEW_ISIN',
            counts,
          ),
        ).toThrow(/ISIN/);
      });
    });

    describe('when both ticker and ISIN are changing with related records', () => {
      it('should throw InstrumentInUseError', () => {
        const counts = createCounts({ prices: 5, holdings: 3 });
        expect(() =>
          service.validateCanUpdateIdentifiers(
            'OLD_TICKER',
            'NEW_TICKER',
            'OLD_ISIN',
            'NEW_ISIN',
            counts,
          ),
        ).toThrow(InstrumentInUseError);
      });

      it('should include both ticker and ISIN in error message', () => {
        const counts = createCounts({ prices: 5 });
        try {
          service.validateCanUpdateIdentifiers(
            'OLD_TICKER',
            'NEW_TICKER',
            'OLD_ISIN',
            'NEW_ISIN',
            counts,
          );
          fail('Expected InstrumentInUseError to be thrown');
        } catch (error) {
          expect(error).toBeInstanceOf(InstrumentInUseError);
          expect((error as InstrumentInUseError).message).toContain('ticker');
          expect((error as InstrumentInUseError).message).toContain('ISIN');
        }
      });

      it('should include all related record counts in error message', () => {
        const counts = createCounts({
          prices: 10,
          holdings: 3,
          movements: 5,
          portfolioDetails: 2,
        });
        try {
          service.validateCanUpdateIdentifiers(
            'OLD_TICKER',
            'NEW_TICKER',
            'OLD_ISIN',
            'NEW_ISIN',
            counts,
          );
          fail('Expected InstrumentInUseError to be thrown');
        } catch (error) {
          expect(error).toBeInstanceOf(InstrumentInUseError);
          expect((error as InstrumentInUseError).message).toContain(
            '10 price(s)',
          );
          expect((error as InstrumentInUseError).message).toContain(
            '3 holding(s)',
          );
          expect((error as InstrumentInUseError).message).toContain(
            '5 movement(s)',
          );
          expect((error as InstrumentInUseError).message).toContain(
            '2 portfolio(s)',
          );
        }
      });
    });

    describe('edge cases', () => {
      it('should not throw when changing from null ticker to new ticker with no related records', () => {
        const counts = createCounts();
        expect(() =>
          service.validateCanUpdateIdentifiers(
            null,
            'NEW_TICKER',
            'ISIN123',
            undefined,
            counts,
          ),
        ).not.toThrow();
      });

      it('should throw when changing from null ticker to new ticker with related records', () => {
        const counts = createCounts({ holdings: 1 });
        expect(() =>
          service.validateCanUpdateIdentifiers(
            null,
            'NEW_TICKER',
            'ISIN123',
            undefined,
            counts,
          ),
        ).toThrow(InstrumentInUseError);
      });

      it('should not throw when changing from null ISIN to new ISIN with no related records', () => {
        const counts = createCounts();
        expect(() =>
          service.validateCanUpdateIdentifiers(
            'TICKER',
            undefined,
            null,
            'NEW_ISIN',
            counts,
          ),
        ).not.toThrow();
      });

      it('should throw when changing from null ISIN to new ISIN with related records', () => {
        const counts = createCounts({ movements: 2 });
        expect(() =>
          service.validateCanUpdateIdentifiers(
            'TICKER',
            undefined,
            null,
            'NEW_ISIN',
            counts,
          ),
        ).toThrow(InstrumentInUseError);
      });
    });
  });
});
