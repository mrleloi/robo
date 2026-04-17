import { Inject, Injectable } from '@nestjs/common';
import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { GetUserQuery } from './get-user.query';
import { GetUserResult } from './get-user.result';
import { UserRepositoryPort } from '../../ports/user-repository.port';
import { USER_REPOSITORY } from '@shared/constants/injection-tokens';
import { NullableType } from '@shared/types/nullable.type';

@Injectable()
@QueryHandler(GetUserQuery)
export class GetUserHandler
  implements IQueryHandler<GetUserQuery, NullableType<GetUserResult>>
{
  constructor(
    @Inject(USER_REPOSITORY)
    private readonly userRepository: UserRepositoryPort,
  ) {}

  async execute(query: GetUserQuery): Promise<NullableType<GetUserResult>> {
    return this.userRepository.findByIdWithRelations(query.id);
  }
}
