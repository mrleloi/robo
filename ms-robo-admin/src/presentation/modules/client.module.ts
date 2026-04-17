import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';

// Controllers
import { ClientController } from '@presentation/http/client/controllers';

// Query Handlers
import { GetMyAccountsHandler } from '@core/application/client/queries/get-my-accounts/get-my-accounts.handler';
import { GetClientsHandler } from '@core/application/client/queries/get-clients/get-clients.handler';
import { GetClientByIdHandler } from '@core/application/client/queries/get-client-by-id/get-client-by-id.handler';

const QueryHandlers = [
  GetMyAccountsHandler,
  GetClientsHandler,
  GetClientByIdHandler,
];

@Module({
  imports: [CqrsModule],
  controllers: [ClientController],
  providers: [...QueryHandlers],
  exports: [...QueryHandlers],
})
export class ClientModule {}
