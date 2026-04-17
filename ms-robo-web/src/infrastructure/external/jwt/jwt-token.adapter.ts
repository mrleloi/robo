import ms from 'ms';
import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import {
  TokenServicePort,
  AccessTokenPayload,
  RefreshTokenPayload,
  AccessTokenResult,
  RefreshTokenResult,
} from '@core/application/identity/ports/token-service.port';
import { AllConfigType } from '@infrastructure/config';

@Injectable()
export class JwtTokenAdapter implements TokenServicePort {
  constructor(
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService<AllConfigType>,
  ) {}

  async signAccessToken(
    payload: AccessTokenPayload,
  ): Promise<AccessTokenResult> {
    const expires = this.configService.getOrThrow('auth.expires', {
      infer: true,
    });
    const secret = this.configService.getOrThrow('auth.secret', {
      infer: true,
    });

    const token = await this.jwtService.signAsync(
      {
        id: payload.id,
        role: payload.role,
        roleId: payload.roleId,
        sessionId: payload.sessionId,
        permissions: payload.permissions,
      },
      { secret, expiresIn: expires },
    );

    const tokenExpires = Date.now() + ms(expires);

    return { token, tokenExpires };
  }

  async signRefreshToken(
    payload: RefreshTokenPayload,
  ): Promise<RefreshTokenResult> {
    const secret = this.configService.getOrThrow('auth.refreshSecret', {
      infer: true,
    });
    const expiresIn = this.configService.getOrThrow('auth.refreshExpires', {
      infer: true,
    });

    const refreshToken = await this.jwtService.signAsync(
      {
        sessionId: payload.sessionId,
        hash: payload.hash,
      },
      { secret, expiresIn },
    );

    return { refreshToken };
  }
}
