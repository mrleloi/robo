/**
 * Command for processing an approved withdraw request
 */
export class ProcessWithdrawRequestCommand {
  constructor(
    public readonly requestId: string,
    public readonly processedBy: string,
    public readonly processedIp?: string,
  ) {}
}
