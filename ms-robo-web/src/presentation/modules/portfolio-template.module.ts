import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';

// Query Handlers (read-only for client)
import { GetTemplatesHandler } from '@core/application/portfolio-template/queries/get-templates/get-templates.handler';
import { GetTemplateHandler } from '@core/application/portfolio-template/queries/get-template/get-template.handler';

const QueryHandlers = [GetTemplatesHandler, GetTemplateHandler];

/**
 * Portfolio Template Module
 *
 * Provides read-only access to portfolio templates for client API.
 * Note: CRUD operations are in robo-admin-api.
 * Repository is provided by the global PersistenceModule.
 */
@Module({
  imports: [CqrsModule],
  controllers: [],
  providers: [...QueryHandlers],
  exports: [...QueryHandlers],
})
export class PortfolioTemplateModule {}
