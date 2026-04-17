import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';

// Controllers
import { AccountGroupController } from '@presentation/http/account/controllers';

// Command Handlers
import { CreateAccountGroupHandler } from '@core/application/account/commands/create-account-group/create-account-group.handler';
import { UpdateAccountGroupHandler } from '@core/application/account/commands/update-account-group/update-account-group.handler';
import { DeleteAccountGroupHandler } from '@core/application/account/commands/delete-account-group/delete-account-group.handler';

// Query Handlers
import { GetAccountGroupHandler } from '@core/application/account/queries/get-account-group/get-account-group.handler';
import { GetAccountGroupsHandler } from '@core/application/account/queries/get-account-groups/get-account-groups.handler';

const CommandHandlers = [
  CreateAccountGroupHandler,
  UpdateAccountGroupHandler,
  DeleteAccountGroupHandler,
];

const QueryHandlers = [GetAccountGroupHandler, GetAccountGroupsHandler];

@Module({
  imports: [CqrsModule],
  controllers: [AccountGroupController],
  providers: [...CommandHandlers, ...QueryHandlers],
  exports: [...CommandHandlers, ...QueryHandlers],
})
export class AccountModule {}
