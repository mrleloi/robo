import { AnswerOption } from '@persistence/entities/questionnaire/question.entity';

export class UpdateQuestionCommand {
  constructor(
    public readonly id: string,
    public readonly name?: string,
    public readonly displayName?: string,
    public readonly description?: string | null,
    public readonly page?: string,
    public readonly sequence?: number,
    public readonly questionNum?: string | null,
    public readonly questionDetail?: string,
    public readonly answerType?: string,
    public readonly answerOptions?: AnswerOption[] | null,
    public readonly parentId?: string | null,
  ) {}
}
