import { Inject, Injectable } from '@nestjs/common';
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { SsoCallbackCommand } from './sso-callback.command';
import { SsoLoginResult } from './sso-callback.result';
import { UserRepositoryPort } from '../../ports/user-repository.port';
import { KeycloakOidcPort } from '../../ports/keycloak-oidc.port';
import { UserNotFoundError } from '@core/domain/identity/errors/identity.errors';
import { RoleEnum } from '@core/domain/identity/entities/role.enum';
import {
  USER_REPOSITORY,
  KEYCLOAK_OIDC_PORT,
} from '@shared/constants/injection-tokens';
import { AuthSessionService } from '../../services/auth-session.service';

const ALLOWED_ROLES: RoleEnum[] = [
  RoleEnum.TradingRepresentative,
  RoleEnum.User,
];

@Injectable()
@CommandHandler(SsoCallbackCommand)
export class SsoCallbackHandler
  implements ICommandHandler<SsoCallbackCommand, SsoLoginResult>
{
  constructor(
    @Inject(USER_REPOSITORY)
    private readonly userRepository: UserRepositoryPort,
    @Inject(KEYCLOAK_OIDC_PORT)
    private readonly keycloakOidcPort: KeycloakOidcPort,
    private readonly authSessionService: AuthSessionService,
  ) {}

  async execute(command: SsoCallbackCommand): Promise<SsoLoginResult> {
    // Exchange authorization code for tokens
    const tokenResult = await this.keycloakOidcPort.exchangeCode(
      command.code,
      command.codeVerifier,
      command.redirectUri,
    );

    // Verify ID token and extract claims
    const claims = await this.keycloakOidcPort.verifyIdToken(
      tokenResult.idToken,
    );

    // Find user by Keycloak subject ID
    const user = await this.userRepository.findByKeycloakSubjectId(claims.sub);

    if (!user) {
      throw new UserNotFoundError(claims.sub);
    }

    // Create auth session (role validation, session, tokens)
    const session = await this.authSessionService.createAuthSession({
      user,
      allowedRoles: ALLOWED_ROLES,
    });

    return new SsoLoginResult(
      session.token,
      session.tokenExpires,
      session.refreshToken,
      session.userWithRelations,
      session.roleName,
      tokenResult.idToken,
    );
  }
}
