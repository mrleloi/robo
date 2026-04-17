import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';

// Modules
import { PortfolioRequestModule } from './portfolio-request.module';

// Controllers
import { PortfolioController } from '@presentation/http/portfolio/controllers';

// Query Handlers
import { GetMyPortfoliosHandler } from '@core/application/portfolio/queries/get-my-portfolios/get-my-portfolios.handler';
import { GetPortfolioByIdHandler } from '@core/application/portfolio/queries/get-portfolio-by-id/get-portfolio-by-id.handler';

// Command Handlers
import { UpdatePortfolioHandler } from '@core/application/portfolio/commands/update-portfolio/update-portfolio.handler';
import { DeletePortfolioHandler } from '@core/application/portfolio/commands/delete-portfolio/delete-portfolio.handler';
import { UpdatePortfolioStrategyHandler } from '@core/application/portfolio/commands/update-portfolio-strategy/update-portfolio-strategy.handler';

// All Query Handlers
const QueryHandlers = [GetMyPortfoliosHandler, GetPortfolioByIdHandler];

// All Command Handlers
const CommandHandlers = [
  UpdatePortfolioHandler,
  DeletePortfolioHandler,
  UpdatePortfolioStrategyHandler,
];

@Module({
  imports: [CqrsModule, PortfolioRequestModule],
  controllers: [PortfolioController],
  providers: [...QueryHandlers, ...CommandHandlers],
  exports: [...QueryHandlers, ...CommandHandlers],
})
export class PortfolioModule {}
