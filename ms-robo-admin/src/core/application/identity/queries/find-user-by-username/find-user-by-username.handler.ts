import { Inject, Injectable } from '@nestjs/common';
import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { FindUserByUsernameQuery } from './find-user-by-username.query';
import { User } from '@core/domain/identity/entities/user.entity';
import { UserRepositoryPort } from '../../ports/user-repository.port';
import { USER_REPOSITORY } from '@shared/constants/injection-tokens';
import { NullableType } from '@shared/types/nullable.type';

@Injectable()
@QueryHandler(FindUserByUsernameQuery)
export class FindUserByUsernameHandler
  implements IQueryHandler<FindUserByUsernameQuery, NullableType<User>>
{
  constructor(
    @Inject(USER_REPOSITORY)
    private readonly userRepository: UserRepositoryPort,
  ) {}

  async execute(query: FindUserByUsernameQuery): Promise<NullableType<User>> {
    return this.userRepository.findByUsername(query.username);
  }
}
