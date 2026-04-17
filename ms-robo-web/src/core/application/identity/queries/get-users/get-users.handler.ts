import { Inject, Injectable } from '@nestjs/common';
import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { GetUsersQuery } from './get-users.query';
import { GetUsersResult } from './get-users.result';
import { UserRepositoryPort } from '../../ports/user-repository.port';
import { USER_REPOSITORY } from '@shared/constants/injection-tokens';

@Injectable()
@QueryHandler(GetUsersQuery)
export class GetUsersHandler
  implements IQueryHandler<GetUsersQuery, GetUsersResult>
{
  constructor(
    @Inject(USER_REPOSITORY)
    private readonly userRepository: UserRepositoryPort,
  ) {}

  async execute(query: GetUsersQuery): Promise<GetUsersResult> {
    return this.userRepository.findManyWithPaginationAndRelations({
      paginationOptions: query.paginationOptions,
      filterOptions: query.filterOptions,
      sortOptions: query.sortOptions,
    });
  }
}
