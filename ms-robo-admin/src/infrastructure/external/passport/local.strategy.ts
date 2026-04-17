import { Strategy } from 'passport-local';
import { PassportStrategy } from '@nestjs/passport';
import {
  Injectable,
  UnprocessableEntityException,
  HttpStatus,
} from '@nestjs/common';
import { CommandBus } from '@nestjs/cqrs';
import {
  LoginCommand,
  LoginResult,
} from '@core/application/identity/commands/login';
import {
  UserNotFoundError,
  IncorrectPasswordError,
} from '@core/domain/identity/errors';

@Injectable()
export class LocalStrategy extends PassportStrategy(Strategy, 'local') {
  constructor(private readonly commandBus: CommandBus) {
    super({ usernameField: 'username', passwordField: 'password' });
  }

  async validate(username: string, password: string): Promise<LoginResult> {
    try {
      const result = await this.commandBus.execute<LoginCommand, LoginResult>(
        new LoginCommand(username, password),
      );

      return result;
    } catch (e) {
      if (e instanceof UserNotFoundError) {
        throw new UnprocessableEntityException({
          status: HttpStatus.UNPROCESSABLE_ENTITY,
          errors: { username: 'notFound' },
        });
      }
      if (e instanceof IncorrectPasswordError) {
        throw new UnprocessableEntityException({
          status: HttpStatus.UNPROCESSABLE_ENTITY,
          errors: { password: 'incorrectPassword' },
        });
      }
      throw e;
    }
  }
}
