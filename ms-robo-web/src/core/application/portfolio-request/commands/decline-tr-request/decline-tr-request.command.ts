/**
 * Command for a client to decline (reject) a TR-initiated
 * portfolio change request that is pending user confirmation.
 */
export class DeclineTrRequestCommand {
  constructor(
    /** The ID of the portfolio request to decline */
    public readonly requestId: string,
    /** The client user ID who is declining */
    public readonly userId: string,
    /** Optional reason for declining */
    public readonly reason?: string,
    /** Audit: declined by */
    public readonly declinedBy?: string,
    /** Audit: IP address */
    public readonly declinedIp?: string,
  ) {}
}
