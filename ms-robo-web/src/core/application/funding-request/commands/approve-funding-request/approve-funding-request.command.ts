/**
 * Command for approving a funding request
 */
export class ApproveFundingRequestCommand {
  constructor(
    public readonly requestId: string,
    public readonly approverId: string,
    public readonly approvedBy: string,
    public readonly approvedIp?: string,
  ) {}
}
