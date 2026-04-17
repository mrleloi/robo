import { AnswerOption } from '@persistence/entities/questionnaire/question.entity';

export class CreateQuestionCommand {
  constructor(
    public readonly companyId: string,
    public readonly name: string,
    public readonly displayName: string,
    public readonly page: string,
    public readonly sequence: number,
    public readonly questionDetail: string,
    public readonly answerType: string,
    public readonly description?: string | null,
    public readonly questionNum?: string | null,
    public readonly answerOptions?: AnswerOption[] | null,
    public readonly parentId?: string | null,
  ) {}
}
