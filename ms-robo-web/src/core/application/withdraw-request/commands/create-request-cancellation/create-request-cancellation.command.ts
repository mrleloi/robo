/**
 * Command for creating a request cancellation
 */
export class CreateRequestCancellationCommand {
  constructor(
    public readonly accountId: string,
    public readonly requesterId: string,
    public readonly originalRequestId: string,
    public readonly cancellationReason: string,
    public readonly createdBy: string,
    public readonly createdIp?: string,
  ) {}
}
