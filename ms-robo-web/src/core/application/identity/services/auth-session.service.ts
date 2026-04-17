import crypto from 'crypto';
import { Inject, Injectable } from '@nestjs/common';
import { SessionRepositoryPort } from '../ports/session-repository.port';
import { TokenServicePort, JwtPermission } from '../ports/token-service.port';
import {
  UserRepositoryPort,
  UserWithRelations,
} from '../ports/user-repository.port';
import { User } from '@core/domain/identity/entities/user.entity';
import { InvalidCredentialsError } from '@core/domain/identity/errors/identity.errors';
import { RoleEnum } from '@core/domain/identity/entities/role.enum';
import {
  USER_REPOSITORY,
  SESSION_REPOSITORY,
  TOKEN_SERVICE,
  ROLE_REPOSITORY,
} from '@shared/constants/injection-tokens';
import { RoleRepository } from '@persistence/repositories/abstracts';

export interface AuthSessionInput {
  user: User;
  allowedRoles: RoleEnum[];
}

export interface AuthSessionOutput {
  token: string;
  tokenExpires: number;
  refreshToken: string;
  userWithRelations: UserWithRelations;
  roleName: string;
}

@Injectable()
export class AuthSessionService {
  constructor(
    @Inject(USER_REPOSITORY)
    private readonly userRepository: UserRepositoryPort,
    @Inject(SESSION_REPOSITORY)
    private readonly sessionRepository: SessionRepositoryPort,
    @Inject(TOKEN_SERVICE)
    private readonly tokenService: TokenServicePort,
    @Inject(ROLE_REPOSITORY)
    private readonly roleRepository: RoleRepository,
  ) {}

  async createAuthSession(input: AuthSessionInput): Promise<AuthSessionOutput> {
    const { user, allowedRoles } = input;

    if (!user.roleId) {
      throw new InvalidCredentialsError();
    }

    // Load role with permissions
    const roleWithPermissions =
      await this.roleRepository.findByIdWithPermissions(user.roleId);

    if (!roleWithPermissions) {
      throw new InvalidCredentialsError();
    }

    if (!allowedRoles.includes(roleWithPermissions.name as RoleEnum)) {
      throw new InvalidCredentialsError();
    }

    // Map permissions for JWT
    const permissions: JwtPermission[] = roleWithPermissions.permissions
      ? roleWithPermissions.permissions.map((p) => ({
          code: p.permissionCode,
          scope: p.scope,
        }))
      : [];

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
      role: roleWithPermissions.name,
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

    return {
      token,
      tokenExpires,
      refreshToken,
      userWithRelations: userWithRelations!,
      roleName: roleWithPermissions.name,
    };
  }
}
