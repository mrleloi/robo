import crypto from 'crypto';
import { Inject, Injectable } from '@nestjs/common';
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { LoginCommand } from './login.command';
import { LoginResult } from './login.result';
import { UserRepositoryPort } from '../../ports/user-repository.port';
import { SessionRepositoryPort } from '../../ports/session-repository.port';
import {
  TokenServicePort,
  JwtPermission,
} from '../../ports/token-service.port';
import { PasswordHasherPort } from '../../ports/password-hasher.port';
import { Credentials } from '@core/domain/identity/value-objects/credentials.vo';
import {
  InvalidCredentialsError,
  IncorrectPasswordError,
} from '@core/domain/identity/errors/identity.errors';
import { RoleEnum } from '@core/domain/identity/entities/role.enum';
import {
  USER_REPOSITORY,
  SESSION_REPOSITORY,
  TOKEN_SERVICE,
  PASSWORD_HASHER,
  ROLE_REPOSITORY,
} from '@shared/constants/injection-tokens';
import { RoleRepository } from '@persistence/repositories/abstracts';

@Injectable()
@CommandHandler(LoginCommand)
export class LoginHandler
  implements ICommandHandler<LoginCommand, LoginResult>
{
  constructor(
    @Inject(USER_REPOSITORY)
    private readonly userRepository: UserRepositoryPort,
    @Inject(SESSION_REPOSITORY)
    private readonly sessionRepository: SessionRepositoryPort,
    @Inject(TOKEN_SERVICE)
    private readonly tokenService: TokenServicePort,
    @Inject(PASSWORD_HASHER)
    private readonly passwordHasher: PasswordHasherPort,
    @Inject(ROLE_REPOSITORY)
    private readonly roleRepository: RoleRepository,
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

    // Load role to check access — only admin roles allowed
    const ADMIN_ROLES: string[] = [
      RoleEnum.TradingRepresentative,
      RoleEnum.Staff,
      RoleEnum.BackOfficeUser,
      RoleEnum.SystemAdministrator,
    ];

    let permissions: JwtPermission[] = [];
    let roleName: string | undefined;

    if (user.roleId) {
      const roleWithPermissions =
        await this.roleRepository.findByIdWithPermissions(user.roleId);
      if (roleWithPermissions) {
        roleName = roleWithPermissions.name;
        if (roleWithPermissions.permissions) {
          permissions = roleWithPermissions.permissions.map((p) => ({
            code: p.permissionCode,
            scope: p.scope,
          }));
        }
      }
    }

    if (!roleName || !ADMIN_ROLES.includes(roleName)) {
      throw new InvalidCredentialsError();
    }

    // Generate session hash
    const hash = crypto
      .createHash('sha256')
      .update(crypto.randomUUID())
      .digest('hex');

    // Create session
    const session = await this.sessionRepository.create({
      user,
      hash,
    });

    // Generate tokens
    const { token, tokenExpires } = await this.tokenService.signAccessToken({
      id: user.id,
      role: roleName,
      roleId: user.roleId,
      sessionId: session.id,
      permissions,
    });

    const { refreshToken } = await this.tokenService.signRefreshToken({
      sessionId: session.id,
      hash,
    });

    // Load user with relations for the response
    const userWithRelations = await this.userRepository.findByIdWithRelations(
      user.id,
    );

    // userWithRelations should always exist since we just verified the user
    return new LoginResult(
      token,
      tokenExpires,
      refreshToken,
      userWithRelations!,
    );
  }
}
