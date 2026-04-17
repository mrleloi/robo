import { Inject, Injectable } from '@nestjs/common';
import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { GetUserQuery } from './get-user.query';
import { GetUserResult } from './get-user.result';
import { UserRepositoryPort } from '../../ports/user-repository.port';
import {
  USER_REPOSITORY,
  ROLE_REPOSITORY,
} from '@shared/constants/injection-tokens';
import { NullableType } from '@shared/types/nullable.type';
import { RoleRepository } from '@persistence/repositories/abstracts';

@Injectable()
@QueryHandler(GetUserQuery)
export class GetUserHandler
  implements IQueryHandler<GetUserQuery, NullableType<GetUserResult>>
{
  constructor(
    @Inject(USER_REPOSITORY)
    private readonly userRepository: UserRepositoryPort,
    @Inject(ROLE_REPOSITORY)
    private readonly roleRepository: RoleRepository,
  ) {}

  async execute(query: GetUserQuery): Promise<NullableType<GetUserResult>> {
    const userWithRelations = await this.userRepository.findByIdWithRelations(
      query.id,
    );

    if (!userWithRelations) {
      return null;
    }

    const result: GetUserResult = { ...userWithRelations };

    // Load role with permissions if user has a roleId
    if (userWithRelations.user.roleId) {
      const roleWithPermissions =
        await this.roleRepository.findByIdWithPermissions(
          userWithRelations.user.roleId,
        );

      if (roleWithPermissions) {
        result.role = {
          id: roleWithPermissions.id,
          name: roleWithPermissions.name,
          displayName: roleWithPermissions.displayName,
        };
        result.permissions = (roleWithPermissions.permissions ?? []).map(
          (p) => ({
            code: p.permissionCode,
            scope: p.scope,
          }),
        );
      }
    }

    return result;
  }
}
