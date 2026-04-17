/**
 * Marker query for exporting all portfolios (Button 1).
 * Takes no parameters — the handler returns every visible portfolio row.
 */
export class ExportPortfoliosQuery {
  readonly kind = 'ExportPortfoliosQuery' as const;
}
