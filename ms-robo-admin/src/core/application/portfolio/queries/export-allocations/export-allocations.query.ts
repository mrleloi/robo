/**
 * Marker query for exporting all portfolio allocations (Button 2).
 * Takes no parameters — the handler returns every visible allocation row.
 */
export class ExportAllocationsQuery {
  readonly kind = 'ExportAllocationsQuery' as const;
}
