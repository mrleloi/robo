import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Request,
  UseGuards,
} from '@nestjs/common';
import { CommandBus, QueryBus } from '@nestjs/cqrs';
import { AuthGuard } from '@nestjs/passport';
import {
  ApiBearerAuth,
  ApiBody,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { Public } from '@presentation/http/shared/decorators';

// Commands
import { LoginCommand } from '@core/application/identity/commands/login/login.command';
import { LogoutCommand } from '@core/application/identity/commands/logout/logout.command';
import { RefreshTokenCommand } from '@core/application/identity/commands/refresh-token/refresh-token.command';
import { LoginResult } from '@core/application/identity/commands/login/login.result';
import { SsoCallbackCommand } from '@core/application/identity/commands/sso-callback/sso-callback.command';
import { SsoLoginResult } from '@core/application/identity/commands/sso-callback/sso-callback.result';
import { SsoLogoutCommand } from '@core/application/identity/commands/sso-logout/sso-logout.command';
import { SsoLogoutResult } from '@core/application/identity/commands/sso-logout/sso-logout.result';

// Queries
import { GetUserQuery } from '@core/application/identity/queries/get-user/get-user.query';
import { GetUserResult } from '@core/application/identity/queries/get-user/get-user.result';

// DTOs
import {
  LoginRequestDto,
  LoginResponseDto,
  UserResponseDto,
  SsoCallbackRequestDto,
  SsoLogoutRequestDto,
} from '../dto';

// Domain entities
import type { User } from '@core/domain/identity/entities/user.entity';
import type { UserWithRelations } from '@core/application/identity/ports/user-repository.port';

@ApiTags('Auth (CQRS)')
@Controller({
  path: 'auth',
  version: '1',
})
export class AuthCqrsController {
  constructor(
    private readonly commandBus: CommandBus,
    private readonly queryBus: QueryBus,
  ) {}

  @Public()
  @ApiOperation({
    summary: 'Login with username and password (CQRS)',
    description: 'Authenticate user using CQRS CommandBus',
  })
  @ApiBody({ type: () => LoginRequestDto })
  @ApiOkResponse({
    type: () => LoginResponseDto,
    description: 'Returns access token, refresh token, and user information',
  })
  @Post('login')
  @HttpCode(HttpStatus.OK)
  async login(@Body() dto: LoginRequestDto): Promise<LoginResponseDto> {
    const result: LoginResult = await this.commandBus.execute(
      new LoginCommand(dto.username, dto.password),
    );

    return this.toLoginResponse(result);
  }

  @ApiOperation({
    summary: 'Get current user profile (CQRS)',
    description:
      'Returns the authenticated user profile with related entities ' +
      '(Agent/Client/Account) using QueryBus',
  })
  @ApiBearerAuth()
  @ApiOkResponse({
    type: () => UserResponseDto,
    description: 'Current user profile with relations',
  })
  @Get('me')
  @HttpCode(HttpStatus.OK)
  async me(@Request() request): Promise<UserResponseDto | null> {
    const result: GetUserResult | null = await this.queryBus.execute(
      new GetUserQuery(request.user.id),
    );

    if (!result) return null;

    const userResponse = this.toUserResponseWithRelations(result);
    // Add role name from JWT (already decoded by passport)
    if (request.user.role) {
      userResponse.role = request.user.role;
    }
    return userResponse;
  }

  @Public()
  @ApiOperation({
    summary: 'Refresh access token (CQRS)',
    description: 'Get a new access token using the refresh token',
  })
  @ApiBearerAuth()
  @ApiOkResponse({
    type: () => LoginResponseDto,
    description: 'New access token and refresh token',
  })
  @Post('refresh')
  @UseGuards(AuthGuard('jwt-refresh'))
  @HttpCode(HttpStatus.OK)
  async refresh(@Request() request): Promise<LoginResponseDto> {
    const result: LoginResult = await this.commandBus.execute(
      new RefreshTokenCommand(request.user.sessionId, request.user.hash),
    );

    return this.toLoginResponse(result);
  }

  @ApiOperation({
    summary: 'Logout',
    description: 'Invalidate the current session using CommandBus',
  })
  @ApiBearerAuth()
  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  async logout(@Request() request): Promise<void> {
    await this.commandBus.execute(new LogoutCommand(request.user.sessionId));
  }

  @Public()
  @ApiOperation({
    summary: 'SSO callback',
    description: 'Exchange Keycloak authorization code for application tokens',
  })
  @ApiBody({ type: () => SsoCallbackRequestDto })
  @ApiOkResponse({
    type: () => LoginResponseDto,
    description:
      'Returns access token, refresh token, user information, and idTokenHint',
  })
  @Post('sso/callback')
  @HttpCode(HttpStatus.OK)
  async ssoCallback(
    @Body() dto: SsoCallbackRequestDto,
  ): Promise<LoginResponseDto & { idTokenHint: string }> {
    const result: SsoLoginResult = await this.commandBus.execute(
      new SsoCallbackCommand(dto.code, dto.codeVerifier, dto.redirectUri),
    );

    return {
      ...this.toLoginResponse(result),
      idTokenHint: result.idTokenHint,
    };
  }

  @ApiOperation({
    summary: 'SSO logout',
    description:
      'Invalidate the current session and return Keycloak logout URL',
  })
  @ApiBearerAuth()
  @Post('sso/logout')
  @HttpCode(HttpStatus.OK)
  async ssoLogout(
    @Body() dto: SsoLogoutRequestDto,
    @Request() request,
  ): Promise<{ logoutUrl: string | null }> {
    const result: SsoLogoutResult = await this.commandBus.execute(
      new SsoLogoutCommand(request.user.sessionId, dto.idTokenHint),
    );

    return { logoutUrl: result.logoutUrl };
  }

  private toLoginResponse(result: LoginResult): LoginResponseDto {
    const user = this.toUserResponseWithRelations(result.userWithRelations);
    if (result.roleName) {
      user.role = result.roleName;
    }
    return {
      token: result.token,
      refreshToken: result.refreshToken,
      tokenExpires: result.tokenExpires,
      user,
    };
  }

  private toUserResponse(user: User): UserResponseDto {
    return {
      id: user.id,
      username: user.username,
      roleId: user.roleId,
      firstName: user.firstName,
      lastName: user.lastName,
      companyId: user.companyId,
      contactId: user.contactId,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    };
  }

  private toUserResponseWithRelations(
    result: UserWithRelations,
  ): UserResponseDto {
    return {
      id: result.user.id,
      username: result.user.username,
      roleId: result.user.roleId,
      firstName: result.user.firstName,
      lastName: result.user.lastName,
      companyId: result.user.companyId,
      contactId: result.user.contactId,
      createdAt: result.user.createdAt,
      updatedAt: result.user.updatedAt,
      agent: result.agent ?? undefined,
      client: result.client ?? undefined,
      account: result.account ?? undefined,
    };
  }
}
