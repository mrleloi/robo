import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import { LoggerModule } from '@infrastructure/logger/logger.module';

// Controllers
import {
  QuestionnaireManagementController,
  ClientRiskProfileController,
} from '@presentation/http/questionnaire/controllers';

// Command Handlers (Admin only)
import { CreateQuestionHandler } from '@core/application/questionnaire/commands/create-question/create-question.handler';
import { UpdateQuestionHandler } from '@core/application/questionnaire/commands/update-question/update-question.handler';
import { DeleteQuestionHandler } from '@core/application/questionnaire/commands/delete-question/delete-question.handler';
import { UpdateClientRiskProfileHandler } from '@core/application/questionnaire/commands/update-client-risk-profile/update-client-risk-profile.handler';

// Query Handlers (Admin only)
import { GetQuestionsHandler } from '@core/application/questionnaire/queries/get-questions/get-questions.handler';
import { GetAllSubmissionsHandler } from '@core/application/questionnaire/queries/get-all-submissions/get-all-submissions.handler';
import { GetClientRiskProfileHandler } from '@core/application/questionnaire/queries/get-client-risk-profile/get-client-risk-profile.handler';
import { GetClientAccountsHandler } from '@core/application/questionnaire/queries/get-client-accounts/get-client-accounts.handler';

// All Command Handlers
const CommandHandlers = [
  CreateQuestionHandler,
  UpdateQuestionHandler,
  DeleteQuestionHandler,
  UpdateClientRiskProfileHandler,
];

// All Query Handlers
const QueryHandlers = [
  GetQuestionsHandler,
  GetAllSubmissionsHandler,
  GetClientRiskProfileHandler,
  GetClientAccountsHandler,
];

@Module({
  imports: [CqrsModule, LoggerModule],
  controllers: [QuestionnaireManagementController, ClientRiskProfileController],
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
