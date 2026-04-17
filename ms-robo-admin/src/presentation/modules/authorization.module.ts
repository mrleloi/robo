import { Module } from '@nestjs/common';
import { CqrsModule } from '@nestjs/cqrs';

// Controllers
import { RolesController } from '@presentation/http/authorization/controllers/roles.controller';

// Command Handlers
import { CreateRoleHandler } from '@core/application/authorization/commands/create-role/create-role.handler';
import { UpdateRoleHandler } from '@core/application/authorization/commands/update-role/update-role.handler';
import { DeleteRoleHandler } from '@core/application/authorization/commands/delete-role/delete-role.handler';
import { AddPermissionHandler } from '@core/application/authorization/commands/add-permission/add-permission.handler';
import { RemovePermissionHandler } from '@core/application/authorization/commands/remove-permission/remove-permission.handler';

// Query Handlers
import { GetRolesHandler } from '@core/application/authorization/queries/get-roles/get-roles.handler';
import { GetRoleByIdHandler } from '@core/application/authorization/queries/get-role-by-id/get-role-by-id.handler';

// Guards
import { PermissionGuard } from '@presentation/http/shared/guards/permission.guard';

// All Command Handlers
const CommandHandlers = [
  CreateRoleHandler,
  UpdateRoleHandler,
  DeleteRoleHandler,
  AddPermissionHandler,
  RemovePermissionHandler,
];

// All Query Handlers
const QueryHandlers = [GetRolesHandler, GetRoleByIdHandler];

/**
 * Authorization Module
 *
 * Provides Role-Based Access Control (RBAC) functionality:
 * - Role management (CRUD operations)
 * - Permission management
 * - PermissionGuard for route protection
 *
 * Uses PersistenceModule (global) for repository access.
 */
@Module({
  imports: [CqrsModule],
  controllers: [RolesController],
  providers: [
    // Register all handlers
    ...CommandHandlers,
    ...QueryHandlers,

    // Permission Guard
    PermissionGuard,
  ],
  exports: [
    // Export handlers for direct injection if needed
    ...CommandHandlers,
    ...QueryHandlers,

    // Export guard for use in other modules
    PermissionGuard,
  ],
})
export class AuthorizationModule {}
