import { Inject, Injectable } from '@nestjs/common';
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { LoginCommand } from './login.command';
import { LoginResult } from './login.result';
import { UserRepositoryPort } from '../../ports/user-repository.port';
import { PasswordHasherPort } from '../../ports/password-hasher.port';
import { Credentials } from '@core/domain/identity/value-objects/credentials.vo';
import {
  InvalidCredentialsError,
  IncorrectPasswordError,
} from '@core/domain/identity/errors/identity.errors';
import { RoleEnum } from '@core/domain/identity/entities/role.enum';
import {
  USER_REPOSITORY,
  PASSWORD_HASHER,
} from '@shared/constants/injection-tokens';
import { AuthSessionService } from '../../services/auth-session.service';

const ALLOWED_ROLES: RoleEnum[] = [
  RoleEnum.TradingRepresentative,
  RoleEnum.User,
];

@Injectable()
@CommandHandler(LoginCommand)
export class LoginHandler
  implements ICommandHandler<LoginCommand, LoginResult>
{
  constructor(
    @Inject(USER_REPOSITORY)
    private readonly userRepository: UserRepositoryPort,
    @Inject(PASSWORD_HASHER)
    private readonly passwordHasher: PasswordHasherPort,
    private readonly authSessionService: AuthSessionService,
  ) {}

  async execute(command: LoginCommand): Promise<LoginResult> {
    // Validate credentials using value objects
    const credentials = Credentials.create(command.username, command.password);

    // Find user by username
    const user = await this.userRepository.findByUsername(
      credentials.username.value,
    );

    if (!user) {
      throw new InvalidCredentialsError();
    }

    if (!user.password) {
      throw new IncorrectPasswordError();
    }

    // Verify password
    const isPasswordValid = await this.passwordHasher.compare(
      credentials.password.value,
      user.password,
    );

    if (!isPasswordValid) {
      throw new InvalidCredentialsError();
    }

    // Create auth session (role validation, session, tokens)
    const session = await this.authSessionService.createAuthSession({
      user,
      allowedRoles: ALLOWED_ROLES,
    });

    return new LoginResult(
      session.token,
      session.tokenExpires,
      session.refreshToken,
      session.userWithRelations,
      session.roleName,
    );
  }
}
