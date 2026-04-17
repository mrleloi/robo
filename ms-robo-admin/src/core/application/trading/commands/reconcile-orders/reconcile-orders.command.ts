/**
 * Command for triggering manual order reconciliation against FNZ
 */
export class ReconcileOrdersCommand {
  constructor(
    public readonly reconciledBy: string,
    public readonly reconciledIp?: string,
  ) {}
}
