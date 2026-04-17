import crypto from 'crypto';
import { Inject, Injectable } from '@nestjs/common';
import { CommandHandler, ICommandHandler } from '@nestjs/cqrs';
import { RefreshTokenCommand } from './refresh-token.command';
import { LoginResult } from '../login/login.result';
import { SessionRepositoryPort } from '../../ports/session-repository.port';
import {
  TokenServicePort,
  JwtPermission,
} from '../../ports/token-service.port';
import { UserRepositoryPort } from '../../ports/user-repository.port';
import { InvalidSessionError } from '@core/domain/identity/errors/identity.errors';
import {
  SESSION_REPOSITORY,
  TOKEN_SERVICE,
  USER_REPOSITORY,
  ROLE_REPOSITORY,
} from '@shared/constants/injection-tokens';
import { RoleRepository } from '@persistence/repositories/abstracts';

@Injectable()
@CommandHandler(RefreshTokenCommand)
export class RefreshTokenHandler
  implements ICommandHandler<RefreshTokenCommand, LoginResult>
{
  constructor(
    @Inject(SESSION_REPOSITORY)
    private readonly sessionRepository: SessionRepositoryPort,
    @Inject(TOKEN_SERVICE)
    private readonly tokenService: TokenServicePort,
    @Inject(USER_REPOSITORY)
    private readonly userRepository: UserRepositoryPort,
    @Inject(ROLE_REPOSITORY)
    private readonly roleRepository: RoleRepository,
  ) {}

  async execute(command: RefreshTokenCommand): Promise<LoginResult> {
    // Find session by ID
    const session = await this.sessionRepository.findById(command.sessionId);

    if (!session) {
      throw new InvalidSessionError();
    }

    // Verify hash matches
    if (session.hash !== command.hash) {
      throw new InvalidSessionError();
    }

    // Generate new session hash
    const newHash = crypto
      .createHash('sha256')
      .update(crypto.randomUUID())
      .digest('hex');

    // Update session with new hash
    await this.sessionRepository.update(command.sessionId, { hash: newHash });

    // Fetch role to get name and permissions
    const role = await this.roleRepository.findByIdWithPermissions(
      session.user.roleId,
    );

    if (!role) {
      throw new InvalidSessionError();
    }

    // Map permissions for JWT
    const permissions: JwtPermission[] = role.permissions
      ? role.permissions.map((p) => ({
          code: p.permissionCode,
          scope: p.scope,
        }))
      : [];

    // Generate new tokens
    const { token, tokenExpires } = await this.tokenService.signAccessToken({
      id: session.user.id,
      role: role.name,
      roleId: session.user.roleId,
      sessionId: session.id,
      permissions,
    });

    const { refreshToken } = await this.tokenService.signRefreshToken({
      sessionId: session.id,
      hash: newHash,
    });

    // Load user with relations for the response
    const userWithRelations = await this.userRepository.findByIdWithRelations(
      session.user.id,
    );

    return new LoginResult(
      token,
      tokenExpires,
      refreshToken,
      userWithRelations!,
    );
  }
}
