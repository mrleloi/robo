import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';

// Controllers
import { AccountController } from '@presentation/http/account/controllers';

// Command Handlers
import { UpdateAccountHandler } from '@core/application/account/commands/update-account/update-account.handler';

const CommandHandlers = [UpdateAccountHandler];

const QueryHandlers: any[] = [];

@Module({
  imports: [CqrsModule],
  controllers: [AccountController],
  providers: [...CommandHandlers, ...QueryHandlers],
  exports: [...CommandHandlers, ...QueryHandlers],
})
export class AccountModule {}
