/**
 * Summary of a single reconciled order
 */
export interface ReconciledOrderSummary {
  orderId: string;
  transRefCode: string;
  previousStatus: string;
  newStatus: string;
}

/**
 * Result of the reconciliation process
 */
export class ReconcileOrdersResult {
  constructor(
    public readonly totalProcessed: number,
    public readonly totalUpdated: number,
    public readonly filledCount: number,
    public readonly rejectedCount: number,
    public readonly unchangedCount: number,
    public readonly updatedOrders: ReconciledOrderSummary[],
    public readonly message: string,
  ) {}
}
