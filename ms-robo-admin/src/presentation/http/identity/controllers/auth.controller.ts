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

// Queries
import { GetUserQuery } from '@core/application/identity/queries/get-user/get-user.query';
import { GetUserResult } from '@core/application/identity/queries/get-user/get-user.result';

// DTOs
import { LoginRequestDto, LoginResponseDto, UserResponseDto } from '../dto';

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

    return result ? UserResponseDto.fromUserWithRelations(result) : null;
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

  private toLoginResponse(result: LoginResult): LoginResponseDto {
    return {
      token: result.token,
      refreshToken: result.refreshToken,
      tokenExpires: result.tokenExpires,
      user: UserResponseDto.fromUserWithRelations(result.userWithRelations),
    };
  }
}
