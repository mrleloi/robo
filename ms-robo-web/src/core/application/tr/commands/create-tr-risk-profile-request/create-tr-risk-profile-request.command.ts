export interface TrAnswerData {
  questionId: string;
  answer: string;
}

/**
 * Command for TR to create a risk profile request on behalf of a client.
 * This creates a questionnaire submission + portfolio request with PENDING_USER_CONFIRMATION.
 */
export class CreateTrRiskProfileRequestCommand {
  constructor(
    /** The TR's user ID */
    public readonly trUserId: string,
    /** The target client's user ID */
    public readonly targetUserId: string,
    /** Questionnaire answers */
    public readonly answers: TrAnswerData[],
    /** Audit: who created */
    public readonly createdBy: string,
    /** Audit: IP address */
    public readonly createdIp?: string,
  ) {}
}
