import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';

// Controllers
import { ClientController } from '@presentation/http/client/controllers';

// Query Handlers
import { GetMyAccountsHandler } from '@core/application/client/queries/get-my-accounts/get-my-accounts.handler';

const QueryHandlers = [GetMyAccountsHandler];

@Module({
  imports: [CqrsModule],
  controllers: [ClientController],
  providers: [...QueryHandlers],
  exports: [...QueryHandlers],
})
export class ClientModule {}
