/**
 * Command for submitting a withdraw request for approval
 */
export class SubmitWithdrawRequestCommand {
  constructor(
    public readonly requestId: string,
    public readonly submittedBy: string,
    public readonly submittedIp?: string,
  ) {}
}
