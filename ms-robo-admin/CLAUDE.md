# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Overview

`ms-robo-admin` is a NestJS backend service (robo-admin API) for an admin portal of a wealth management / robo-advisory platform. It uses **Clean Architecture** + **CQRS** (via `@nestjs/cqrs`), TypeORM with PostgreSQL, JWT authentication, and integrates with Keycloak and SUS8 external systems.

Package manager: **bun** (required ≥1.0.0).

## Commands

```bash
# Development
bun run start:dev          # Watch mode
bun run build              # Compile to dist/
bun run start:prod         # Run compiled app

# Linting & formatting
bun run lint               # ESLint
bun run format             # Prettier

# Testing
bun run test               # Unit tests (jest, all specs under test/)
bun run test:watch         # Watch mode
bun run test:cov           # With coverage
jest --testPathPattern=identity  # Run a single test file/domain
bun run test:e2e           # E2E tests (spins up docker-compose.e2e.yaml automatically)

# Database
bun run db:generate        # Generate a new TypeORM migration
bun run db:migrate         # Run pending migrations
bun run db:revert          # Revert last migration
bun run seed:run           # Run database seeds
bun run db:sync            # Sync schema via script (check scripts/sync-schema.sh)
bun run db:sync:check      # Dry-run check only

# User sync
bun run sync:sus8          # Manually trigger SUS8 user sync
```

## Architecture

### Layer Structure

```
src/
  core/
    domain/          # Entities, value objects, domain errors, domain services
    application/     # CQRS commands/queries/handlers, port interfaces
  infrastructure/
    config/          # NestJS ConfigModule config factories
    external/        # Adapters for external services (bcrypt, jwt, keycloak, sus8, fnz, passport, storage)
    persistence/     # TypeORM entities, repositories, migrations, mappers, seeds
    adapters/        # Withdrawal/funding request external adapters
    logger/          # Pino logger module
  presentation/
    http/            # Controllers, DTOs, guards, filters, decorators
    modules/         # Feature NestJS modules (wiring CQRS handlers + adapters)
  shared/
    constants/       # Injection tokens (all port Symbol tokens live here)
    exceptions/      # Base exception classes (DomainException, ApplicationException)
    dto/             # Shared DTOs
    utils/           # Shared utilities
    types/           # Legacy shared types (LegacyUser, etc.)

test/
  unit/              # Unit tests mirroring src/ structure
  e2e/               # E2E specs per domain
  helpers/           # Test utilities
  fixtures/          # Test fixtures
```

### Clean Architecture + CQRS Flow

Each domain (identity, account, portfolio, questionnaire, etc.) follows this flow:

1. **Controller** (`presentation/http/<domain>/controllers/`) dispatches a `CommandBus.execute()` or `QueryBus.execute()`
2. **Command/Query** is a plain DTO class in `core/application/<domain>/commands/` or `queries/`
3. **Handler** in the same folder contains business logic, injecting **port interfaces** via Symbol tokens
4. **Ports** (`core/application/<domain>/ports/`) are abstract classes defining the interface for repositories/services
5. **Adapters** in `infrastructure/` implement the ports and are wired in the feature **Module** (`presentation/modules/<domain>.module.ts`)

All injection token Symbols are defined in `src/shared/constants/injection-tokens.ts` and bound to concrete adapters in the feature module's `providers`.

### Global Guards & Filters

Applied in `AppModule` via `APP_GUARD` / `APP_FILTER`:

- **JwtAuthGuard** — validates JWT on every request; routes marked `@Public()` are bypassed
- **AdminOnlyGuard** — restricts access to `TradingRepresentative`, `Staff`, `BackOfficeUser`, `SystemAdministrator` roles; regular `User` role is blocked (should use the separate robo-api instead)
- **DomainExceptionFilter** — catches `DomainException` / `ApplicationException` and maps them to HTTP status codes

### Path Aliases (tsconfig)

| Alias | Resolves to |
|-------|------------|
| `@core/*` | `src/core/*` |
| `@infrastructure/*` | `src/infrastructure/*` |
| `@persistence/*` | `src/infrastructure/persistence/*` |
| `@presentation/*` | `src/presentation/*` |
| `@shared/*` | `src/shared/*` |
| `@test/*` | `test/*` |

### External Integrations

- **Keycloak** — user identity/SSO admin operations (`infrastructure/external/keycloak/`)
- **SUS8** — user data sync source (`infrastructure/external/sus8/`, scheduled sync via `UserSyncModule`)
- **FNZ** — order management integration (`infrastructure/adapters/`, `infrastructure/external/fnz/`)
- **Storage** — file storage for attachments (`infrastructure/external/storage/`)

### Database

PostgreSQL via TypeORM. Migrations are in `src/infrastructure/persistence/migrations/`. Never enable `synchronize: true` in production — always generate and run migrations explicitly.

For local development, a postgres instance is expected on the `robo-network` Docker network. Start it with:
```bash
docker compose --env-file .env.local -f ../docker-compose.postgres.yaml up -d
```
Then run the app locally:
```bash
docker compose -f docker-compose.local.yaml up -d
```

### Adding a New Feature

1. Create domain errors in `core/domain/<domain>/errors/`
2. Define port interfaces in `core/application/<domain>/ports/`
3. Add Symbol tokens to `shared/constants/injection-tokens.ts`
4. Create command/query + handler in `core/application/<domain>/commands/` or `queries/`
5. Implement persistence adapter in `infrastructure/persistence/adapters/` and TypeORM entity/repository under `infrastructure/persistence/`
6. Create the presentation controller + DTOs under `presentation/http/<domain>/`
7. Wire everything in a new or existing module in `presentation/modules/<domain>.module.ts`
8. Register new domain errors in `DomainExceptionFilter` with the appropriate HTTP status

### Exception Conventions

- Throw `DomainException` subclasses for business rule violations (auto-mapped to HTTP by `DomainExceptionFilter`)
- Throw `ApplicationException` subclasses for application-level errors (default: 400)
- Add new error → HTTP status mappings to `domainExceptionStatusMap` in `presentation/http/shared/filters/domain-exception.filter.ts`
