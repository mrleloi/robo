export class GetQuestionsQuery {
  constructor(
    public readonly questionGoal: string,
    public readonly page?: string,
  ) {}
}
