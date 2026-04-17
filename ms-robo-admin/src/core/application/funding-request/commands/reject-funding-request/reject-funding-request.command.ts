/**
 * Command for rejecting a funding request
 */
export class RejectFundingRequestCommand {
  constructor(
    public readonly requestId: string,
    public readonly rejectedBy: string,
    public readonly rejectionReason: string,
    public readonly rejectedIp?: string,
  ) {}
}
