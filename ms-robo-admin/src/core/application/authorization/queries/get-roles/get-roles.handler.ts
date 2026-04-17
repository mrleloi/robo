import { Inject, Injectable } from '@nestjs/common';
import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { GetRolesQuery } from './get-roles.query';
import { GetRolesResult, RoleResult } from './get-roles.result';
import { ROLE_REPOSITORY } from '@shared/constants/injection-tokens';
import { RoleRepository } from '@persistence/repositories/abstracts';

@Injectable()
@QueryHandler(GetRolesQuery)
export class GetRolesHandler
  implements IQueryHandler<GetRolesQuery, GetRolesResult>
{
  constructor(
    @Inject(ROLE_REPOSITORY)
    private readonly roleRepository: RoleRepository,
  ) {}

  async execute(query: GetRolesQuery): Promise<GetRolesResult> {
    if (query.includePermissions) {
      const roles = await this.roleRepository.findAllWithPermissions();
      return roles.map(
        (role): RoleResult => ({
          id: role.id,
          name: role.name,
          displayName: role.displayName,
          description: role.description,
          isSystem: role.isSystem,
          permissions: role.permissions?.map((p) => ({
            code: p.permissionCode,
            resource: p.resource,
            action: p.action,
            scope: p.scope,
          })),
          createdAt: role.createdAt,
          updatedAt: role.updatedAt,
        }),
      );
    }

    const roles = await this.roleRepository.findAll();
    return roles.map(
      (role): RoleResult => ({
        id: role.id,
        name: role.name,
        displayName: role.displayName,
        description: role.description,
        isSystem: role.isSystem,
        createdAt: role.createdAt,
        updatedAt: role.updatedAt,
      }),
    );
  }
}
