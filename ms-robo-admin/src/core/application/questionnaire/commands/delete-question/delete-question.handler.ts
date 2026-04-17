import { Inject, Injectable } from '@nestjs/common';
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { DeleteQuestionCommand } from './delete-question.command';
import { QuestionRepositoryPort } from '../../ports/question-repository.port';
import { QUESTION_REPOSITORY } from '@shared/constants/injection-tokens';
import { QuestionNotFoundError } from '@core/domain/questionnaire/errors';

@Injectable()
@CommandHandler(DeleteQuestionCommand)
export class DeleteQuestionHandler
  implements ICommandHandler<DeleteQuestionCommand, void>
{
  constructor(
    @Inject(QUESTION_REPOSITORY)
    private readonly questionRepository: QuestionRepositoryPort,
  ) {}

  async execute(command: DeleteQuestionCommand): Promise<void> {
    // Verify question exists
    const existing = await this.questionRepository.findById(command.id);
    if (!existing) {
      throw new QuestionNotFoundError(command.id);
    }

    await this.questionRepository.remove(command.id);
  }
}
