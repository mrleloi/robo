import { Inject, Injectable } from '@nestjs/common';
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { UpdateQuestionCommand } from './update-question.command';
import { QuestionEntity } from '@persistence/entities/questionnaire/question.entity';
import { QuestionRepositoryPort } from '../../ports/question-repository.port';
import { QUESTION_REPOSITORY } from '@shared/constants/injection-tokens';
import { QuestionNotFoundError } from '@core/domain/questionnaire/errors';

@Injectable()
@CommandHandler(UpdateQuestionCommand)
export class UpdateQuestionHandler
  implements ICommandHandler<UpdateQuestionCommand, QuestionEntity>
{
  constructor(
    @Inject(QUESTION_REPOSITORY)
    private readonly questionRepository: QuestionRepositoryPort,
  ) {}

  async execute(command: UpdateQuestionCommand): Promise<QuestionEntity> {
    // Verify question exists
    const existing = await this.questionRepository.findById(command.id);
    if (!existing) {
      throw new QuestionNotFoundError(command.id);
    }

    // Build update payload - only include defined fields
    const updatePayload: Partial<QuestionEntity> = {};

    if (command.name !== undefined) updatePayload.name = command.name;
    if (command.displayName !== undefined)
      updatePayload.displayName = command.displayName;
    if (command.description !== undefined)
      updatePayload.description = command.description;
    if (command.page !== undefined) updatePayload.page = command.page;
    if (command.sequence !== undefined)
      updatePayload.sequence = command.sequence;
    if (command.questionNum !== undefined)
      updatePayload.questionNum = command.questionNum;
    if (command.questionDetail !== undefined)
      updatePayload.questionDetail = command.questionDetail;
    if (command.answerType !== undefined)
      updatePayload.answerType = command.answerType;
    if (command.answerOptions !== undefined)
      updatePayload.answerOptions = command.answerOptions;
    if (command.parentId !== undefined)
      updatePayload.parentId = command.parentId;

    const updated = await this.questionRepository.update(
      command.id,
      updatePayload,
    );

    if (!updated) {
      throw new QuestionNotFoundError(command.id);
    }

    return updated;
  }
}
