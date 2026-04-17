/**
 * Command for approving a withdraw request
 */
export class ApproveWithdrawRequestCommand {
  constructor(
    public readonly requestId: string,
    public readonly approverId: string,
    public readonly notes?: string,
    public readonly approvedBy?: string,
    public readonly approvedIp?: string,
  ) {}
}
