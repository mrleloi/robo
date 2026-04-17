import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';

// Controllers
import { PortfolioTemplateController } from '@presentation/http/portfolio-template/controllers';

// Command Handlers
import { CreateTemplateHandler } from '@core/application/portfolio-template/commands/create-template/create-template.handler';
import { UpdateTemplateHandler } from '@core/application/portfolio-template/commands/update-template/update-template.handler';
import { DeleteTemplateHandler } from '@core/application/portfolio-template/commands/delete-template/delete-template.handler';
import { CopyTemplateHandler } from '@core/application/portfolio-template/commands/copy-template/copy-template.handler';

// Query Handlers
import { GetTemplatesHandler } from '@core/application/portfolio-template/queries/get-templates/get-templates.handler';
import { GetTemplateHandler } from '@core/application/portfolio-template/queries/get-template/get-template.handler';

const CommandHandlers = [
  CreateTemplateHandler,
  UpdateTemplateHandler,
  DeleteTemplateHandler,
  CopyTemplateHandler,
];

const QueryHandlers = [GetTemplatesHandler, GetTemplateHandler];

/**
 * Portfolio Template Module
 *
 * Provides admin API for managing portfolio templates (model portfolios).
 * Repository is provided by the global PersistenceModule.
 */
@Module({
  imports: [CqrsModule],
  controllers: [PortfolioTemplateController],
  providers: [...CommandHandlers, ...QueryHandlers],
  exports: [...CommandHandlers, ...QueryHandlers],
})
export class PortfolioTemplateModule {}
