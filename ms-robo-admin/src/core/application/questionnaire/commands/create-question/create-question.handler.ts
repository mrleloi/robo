import { Inject, Injectable } from '@nestjs/common';
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { CreateQuestionCommand } from './create-question.command';
import { QuestionEntity } from '@persistence/entities/questionnaire/question.entity';
import { QuestionRepositoryPort } from '../../ports/question-repository.port';
import { QUESTION_REPOSITORY } from '@shared/constants/injection-tokens';
import { DuplicateQuestionNameError } from '@core/domain/questionnaire/errors';

@Injectable()
@CommandHandler(CreateQuestionCommand)
export class CreateQuestionHandler
  implements ICommandHandler<CreateQuestionCommand, QuestionEntity>
{
  constructor(
    @Inject(QUESTION_REPOSITORY)
    private readonly questionRepository: QuestionRepositoryPort,
  ) {}

  async execute(command: CreateQuestionCommand): Promise<QuestionEntity> {
    // Check for duplicate name
    const existingCount = await this.questionRepository.countByName(
      command.name,
    );
    if (existingCount > 0) {
      throw new DuplicateQuestionNameError(command.name);
    }

    return this.questionRepository.create({
      companyId: command.companyId,
      name: command.name,
      displayName: command.displayName,
      description: command.description,
      page: command.page,
      sequence: command.sequence,
      questionNum: command.questionNum,
      questionDetail: command.questionDetail,
      answerType: command.answerType,
      answerOptions: command.answerOptions,
      parentId: command.parentId,
    });
  }
}
