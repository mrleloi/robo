/**
 * Command for cancelling a withdraw request
 */
export class CancelWithdrawRequestCommand {
  constructor(
    public readonly requestId: string,
    public readonly cancelledBy: string,
    public readonly cancelledByUserId: string,
    public readonly cancelledIp?: string,
  ) {}
}
