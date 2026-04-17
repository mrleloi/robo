export class GetSubmissionByIdQuery {
  constructor(
    public readonly submissionId: string,
    public readonly requestingUserId: string,
    public readonly requestingUserRole: string,
  ) {}
}
