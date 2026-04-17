/**
 * Command for rejecting a withdraw request
 */
export class RejectWithdrawRequestCommand {
  constructor(
    public readonly requestId: string,
    public readonly approverId: string,
    public readonly rejectionReason: string,
    public readonly rejectedBy?: string,
    public readonly rejectedIp?: string,
  ) {}
}
