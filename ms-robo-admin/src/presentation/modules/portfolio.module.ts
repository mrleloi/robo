import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';

// Modules
import { PortfolioRequestModule } from './portfolio-request.module';

// Controllers
import { PortfolioController } from '@presentation/http/portfolio/controllers';

// Query Handlers
import { GetMyPortfoliosHandler } from '@core/application/portfolio/queries/get-my-portfolios/get-my-portfolios.handler';
import { GetPortfolioByIdHandler } from '@core/application/portfolio/queries/get-portfolio-by-id/get-portfolio-by-id.handler';
import { GetAllPortfoliosHandler } from '@core/application/portfolio/queries/get-all-portfolios/get-all-portfolios.handler';
import { ExportPortfoliosHandler } from '@core/application/portfolio/queries/export-portfolios/export-portfolios.handler';
import { ExportAllocationsHandler } from '@core/application/portfolio/queries/export-allocations/export-allocations.handler';

// Command Handlers
import { UpdatePortfolioHandler } from '@core/application/portfolio/commands/update-portfolio/update-portfolio.handler';
import { DeletePortfolioHandler } from '@core/application/portfolio/commands/delete-portfolio/delete-portfolio.handler';

// All Query Handlers
const QueryHandlers = [
  GetMyPortfoliosHandler,
  GetPortfolioByIdHandler,
  GetAllPortfoliosHandler,
  ExportPortfoliosHandler,
  ExportAllocationsHandler,
];

// All Command Handlers
const CommandHandlers = [UpdatePortfolioHandler, DeletePortfolioHandler];

@Module({
  imports: [CqrsModule, PortfolioRequestModule],
  controllers: [PortfolioController],
  providers: [...QueryHandlers, ...CommandHandlers],
  exports: [...QueryHandlers, ...CommandHandlers],
})
export class PortfolioModule {}
