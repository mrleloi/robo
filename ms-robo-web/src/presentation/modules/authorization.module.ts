import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';

// Guards
import { PermissionGuard } from '@presentation/http/shared/guards/permission.guard';

/**
 * Authorization Module
 *
 * Provides Role-Based Access Control (RBAC) functionality for client API:
 * - PermissionGuard for route protection
 *
 * Note: Role management controllers are in robo-admin-api.
 * Uses PersistenceModule (global) for repository access.
 */
@Module({
  imports: [CqrsModule],
  controllers: [],
  providers: [PermissionGuard],
  exports: [PermissionGuard],
})
export class AuthorizationModule {}
