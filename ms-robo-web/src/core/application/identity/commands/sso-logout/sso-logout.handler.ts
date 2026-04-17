import { Inject, Injectable, Logger } from '@nestjs/common';
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { SsoLogoutCommand } from './sso-logout.command';
import { SsoLogoutResult } from './sso-logout.result';
import { SessionRepositoryPort } from '../../ports/session-repository.port';
import { KeycloakOidcPort } from '../../ports/keycloak-oidc.port';
import {
  SESSION_REPOSITORY,
  KEYCLOAK_OIDC_PORT,
} from '@shared/constants/injection-tokens';

@Injectable()
@CommandHandler(SsoLogoutCommand)
export class SsoLogoutHandler
  implements ICommandHandler<SsoLogoutCommand, SsoLogoutResult>
{
  private readonly logger = new Logger(SsoLogoutHandler.name);

  constructor(
    @Inject(SESSION_REPOSITORY)
    private readonly sessionRepository: SessionRepositoryPort,
    @Inject(KEYCLOAK_OIDC_PORT)
    private readonly keycloakOidcPort: KeycloakOidcPort,
  ) {}

  async execute(command: SsoLogoutCommand): Promise<SsoLogoutResult> {
    await this.sessionRepository.deleteById(command.sessionId);

    if (!command.idTokenHint) {
      return new SsoLogoutResult(null);
    }

    try {
      const logoutUrl = await this.keycloakOidcPort.logout(command.idTokenHint);
      return new SsoLogoutResult(logoutUrl);
    } catch (error) {
      this.logger.warn(
        `Failed to get Keycloak logout URL: ${error instanceof Error ? error.message : error}`,
      );
      return new SsoLogoutResult(null);
    }
  }
}
