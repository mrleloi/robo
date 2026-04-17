import { Injectable } from '@nestjs/common';
import { InstrumentInUseError } from '../errors';

export interface RelatedRecordCounts {
  prices: number;
  holdings: number;
  movements: number;
  portfolioDetails: number;
}

@Injectable()
export class InstrumentValidationService {
  /**
   * Validates if an instrument can be deleted.
   * Throws InstrumentInUseError if the instrument has holdings, portfolios, or movements.
   */
  validateCanDelete(counts: RelatedRecordCounts): void {
    const references: string[] = [];

    if (counts.holdings > 0) {
      references.push(`${counts.holdings} holding(s)`);
    }
    if (counts.portfolioDetails > 0) {
      references.push(`${counts.portfolioDetails} portfolio(s)`);
    }
    if (counts.movements > 0) {
      references.push(`${counts.movements} movement(s)`);
    }

    if (references.length > 0) {
      throw new InstrumentInUseError(
        'delete',
        `It is referenced by: ${references.join(', ')}`,
      );
    }
  }

  /**
   * Validates if an instrument's ticker or ISIN can be updated.
   * Throws InstrumentInUseError if the instrument has any related records.
   */
  validateCanUpdateIdentifiers(
    oldTicker: string | null,
    newTicker: string | undefined,
    oldIsin: string | null,
    newIsin: string | undefined,
    counts: RelatedRecordCounts,
  ): void {
    const tickerChanging = newTicker !== undefined && newTicker !== oldTicker;
    const isinChanging = newIsin !== undefined && newIsin !== oldIsin;

    if (!tickerChanging && !isinChanging) {
      return;
    }

    const totalRelated =
      counts.prices +
      counts.holdings +
      counts.movements +
      counts.portfolioDetails;

    if (totalRelated === 0) {
      return;
    }

    const references: string[] = [];

    if (counts.prices > 0) {
      references.push(`${counts.prices} price(s)`);
    }
    if (counts.holdings > 0) {
      references.push(`${counts.holdings} holding(s)`);
    }
    if (counts.movements > 0) {
      references.push(`${counts.movements} movement(s)`);
    }
    if (counts.portfolioDetails > 0) {
      references.push(`${counts.portfolioDetails} portfolio(s)`);
    }

    const changingFields: string[] = [];
    if (tickerChanging) {
      changingFields.push('ticker');
    }
    if (isinChanging) {
      changingFields.push('ISIN');
    }

    throw new InstrumentInUseError(
      'update',
      `Cannot modify ${changingFields.join('/')}. Instrument has ${references.join(', ')}`,
    );
  }
}
