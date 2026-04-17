import { Inject, Injectable } from '@nestjs/common';
import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { GetRoleByIdQuery } from './get-role-by-id.query';
import { RoleResult } from '../get-roles/get-roles.result';
import { ROLE_REPOSITORY } from '@shared/constants/injection-tokens';
import { RoleRepository } from '@persistence/repositories/abstracts';
import { RoleNotFoundError } from '@core/domain/authorization/errors';

@Injectable()
@QueryHandler(GetRoleByIdQuery)
export class GetRoleByIdHandler
  implements IQueryHandler<GetRoleByIdQuery, RoleResult>
{
  constructor(
    @Inject(ROLE_REPOSITORY)
    private readonly roleRepository: RoleRepository,
  ) {}

  async execute(query: GetRoleByIdQuery): Promise<RoleResult> {
    const role = query.includePermissions
      ? await this.roleRepository.findByIdWithPermissions(query.roleId)
      : await this.roleRepository.findById(query.roleId);

    if (!role) {
      throw new RoleNotFoundError(query.roleId);
    }

    const result: RoleResult = {
      id: role.id,
      name: role.name,
      displayName: role.displayName,
      description: role.description,
      isSystem: role.isSystem,
      createdAt: role.createdAt,
      updatedAt: role.updatedAt,
    };

    if (query.includePermissions && 'permissions' in role && role.permissions) {
      result.permissions = role.permissions.map((p) => ({
        code: p.permissionCode,
        resource: p.resource,
        action: p.action,
        scope: p.scope,
      }));
    }

    return result;
  }
}
