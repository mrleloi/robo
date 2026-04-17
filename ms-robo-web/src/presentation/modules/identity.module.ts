import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';
import { PassportModule } from '@nestjs/passport';
import { JwtModule } from '@nestjs/jwt';
import { HttpModule } from '@nestjs/axios';

// Controllers
import { AuthCqrsController } from '@presentation/http/identity/controllers/auth.controller';

// Command Handlers
import { LoginHandler } from '@core/application/identity/commands/login/login.handler';
import { CreateUserHandler } from '@core/application/identity/commands/create-user/create-user.handler';
import { UpdateUserHandler } from '@core/application/identity/commands/update-user/update-user.handler';
import { DeleteUserHandler } from '@core/application/identity/commands/delete-user/delete-user.handler';
import { LogoutHandler } from '@core/application/identity/commands/logout/logout.handler';
import { RefreshTokenHandler } from '@core/application/identity/commands/refresh-token/refresh-token.handler';
import { SsoCallbackHandler } from '@core/application/identity/commands/sso-callback/sso-callback.handler';
import { SsoLogoutHandler } from '@core/application/identity/commands/sso-logout/sso-logout.handler';

// Application Services
import { AuthSessionService } from '@core/application/identity/services/auth-session.service';

// Query Handlers
import { GetUserHandler } from '@core/application/identity/queries/get-user/get-user.handler';
import { GetUsersHandler } from '@core/application/identity/queries/get-users/get-users.handler';
import { FindUserByUsernameHandler } from '@core/application/identity/queries/find-user-by-username/find-user-by-username.handler';

// Infrastructure Adapters - External
import { BcryptPasswordHasherAdapter } from '@infrastructure/external/bcrypt/bcrypt-password-hasher.adapter';
import { JwtTokenAdapter } from '@infrastructure/external/jwt/jwt-token.adapter';
import { KeycloakOidcAdapter } from '@infrastructure/external/keycloak/keycloak-oidc.adapter';

// Infrastructure Adapters - Passport Strategies
import {
  JwtStrategy,
  JwtRefreshStrategy,
  AnonymousStrategy,
  LocalStrategy,
} from '@infrastructure/external/passport';

// Infrastructure Adapters - Persistence
import { UserRepositoryAdapter } from '@infrastructure/persistence/adapters/user-repository.adapter';
import { SessionRepositoryAdapter } from '@infrastructure/persistence/adapters/session-repository.adapter';

// Injection Tokens
import {
  USER_REPOSITORY,
  SESSION_REPOSITORY,
  TOKEN_SERVICE,
  PASSWORD_HASHER,
  ID_GENERATOR,
  KEYCLOAK_OIDC_PORT,
} from '@shared/constants/injection-tokens';
import { IdGeneratorPort } from '@core/application/shared/ports/id-generator.port';

// Repositories (from PersistenceModule - will be injected into adapters)
import {
  UserRepository,
  SessionRepository,
  AgentRepository,
  ClientRepository,
  AccountRepository,
} from '@persistence/repositories';

// All Passport Strategies
const PassportStrategies = [
  JwtStrategy,
  JwtRefreshStrategy,
  AnonymousStrategy,
  LocalStrategy,
];

// All Command Handlers
const CommandHandlers = [
  LoginHandler,
  CreateUserHandler,
  UpdateUserHandler,
  DeleteUserHandler,
  LogoutHandler,
  RefreshTokenHandler,
  SsoCallbackHandler,
  SsoLogoutHandler,
];

// All Query Handlers
const QueryHandlers = [
  GetUserHandler,
  GetUsersHandler,
  FindUserByUsernameHandler,
];

@Module({
  imports: [CqrsModule, PassportModule, JwtModule.register({}), HttpModule],
  controllers: [AuthCqrsController],
  providers: [
    // Infrastructure Adapters - External
    BcryptPasswordHasherAdapter,
    JwtTokenAdapter,
    KeycloakOidcAdapter,

    // Infrastructure Adapters - Persistence (inject legacy repos and ID generator)
    {
      provide: UserRepositoryAdapter,
      useFactory: (
        legacyRepo: UserRepository,
        agentRepo: AgentRepository,
        clientRepo: ClientRepository,
        accountRepo: AccountRepository,
        idGenerator: IdGeneratorPort,
      ) =>
        new UserRepositoryAdapter(
          legacyRepo,
          agentRepo,
          clientRepo,
          accountRepo,
          idGenerator,
        ),
      inject: [
        UserRepository,
        AgentRepository,
        ClientRepository,
        AccountRepository,
        ID_GENERATOR,
      ],
    },
    {
      provide: SessionRepositoryAdapter,
      useFactory: (
        legacyRepo: SessionRepository,
        idGenerator: IdGeneratorPort,
      ) => new SessionRepositoryAdapter(legacyRepo, idGenerator),
      inject: [SessionRepository, ID_GENERATOR],
    },

    // Port Bindings - bind Symbol tokens to adapters
    {
      provide: TOKEN_SERVICE,
      useExisting: JwtTokenAdapter,
    },
    {
      provide: PASSWORD_HASHER,
      useExisting: BcryptPasswordHasherAdapter,
    },
    {
      provide: USER_REPOSITORY,
      useExisting: UserRepositoryAdapter,
    },
    {
      provide: SESSION_REPOSITORY,
      useExisting: SessionRepositoryAdapter,
    },
    {
      provide: KEYCLOAK_OIDC_PORT,
      useExisting: KeycloakOidcAdapter,
    },

    // Application Services
    AuthSessionService,

    // Register all handlers
    ...CommandHandlers,
    ...QueryHandlers,

    // Register Passport strategies
    ...PassportStrategies,
  ],
  exports: [
    // Export tokens for other modules
    TOKEN_SERVICE,
    PASSWORD_HASHER,
    USER_REPOSITORY,
    SESSION_REPOSITORY,

    // Export handlers for direct injection if needed
    ...CommandHandlers,
    ...QueryHandlers,
  ],
})
export class IdentityModule {}
