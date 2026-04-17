import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import { LoggerModule } from '@infrastructure/logger/logger.module';

// Controllers
import { QuestionnaireController } from '@presentation/http/questionnaire/controllers';

// Command Handlers
import { SubmitQuestionnaireHandler } from '@core/application/questionnaire/commands/submit-questionnaire/submit-questionnaire.handler';
import { CreateQuestionHandler } from '@core/application/questionnaire/commands/create-question/create-question.handler';
import { UpdateQuestionHandler } from '@core/application/questionnaire/commands/update-question/update-question.handler';
import { DeleteQuestionHandler } from '@core/application/questionnaire/commands/delete-question/delete-question.handler';

// Query Handlers
import { GetQuestionsHandler } from '@core/application/questionnaire/queries/get-questions/get-questions.handler';
import { GetSubmissionsHandler } from '@core/application/questionnaire/queries/get-submissions/get-submissions.handler';
import { GetSubmissionByIdHandler } from '@core/application/questionnaire/queries/get-submission-by-id/get-submission-by-id.handler';
import { GetAllSubmissionsHandler } from '@core/application/questionnaire/queries/get-all-submissions/get-all-submissions.handler';

// All Command Handlers
const CommandHandlers = [
  SubmitQuestionnaireHandler,
  CreateQuestionHandler,
  UpdateQuestionHandler,
  DeleteQuestionHandler,
];

// All Query Handlers
const QueryHandlers = [
  GetQuestionsHandler,
  GetSubmissionsHandler,
  GetSubmissionByIdHandler,
  GetAllSubmissionsHandler,
];

@Module({
  imports: [CqrsModule, LoggerModule],
  controllers: [QuestionnaireController],
  providers: [
    // Register all handlers
    ...CommandHandlers,
    ...QueryHandlers,
  ],
  exports: [
    // Export handlers for direct injection if needed
    ...CommandHandlers,
    ...QueryHandlers,
  ],
})
export class QuestionnaireModule {}
