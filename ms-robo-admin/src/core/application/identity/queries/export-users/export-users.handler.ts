import { Inject, Injectable } from '@nestjs/common';
import { IQueryHandler, QueryHandler } from '@nestjs/cqrs';
import { ExportUsersQuery } from './export-users.query';
import { ExportUsersResult } from './export-users.result';
import { USER_REPOSITORY } from '@shared/constants/injection-tokens';
import { escapeCsv } from '@shared/utils';
import type { UserRepositoryPort } from '../../ports/user-repository.port';
import type { User } from '@core/domain/identity/entities/user.entity';

@Injectable()
@QueryHandler(ExportUsersQuery)
export class ExportUsersHandler
  implements IQueryHandler<ExportUsersQuery, ExportUsersResult>
{
  constructor(
    @Inject(USER_REPOSITORY)
    private readonly userRepository: UserRepositoryPort,
  ) {}

  async execute(query: ExportUsersQuery): Promise<ExportUsersResult> {
    const users = await this.userRepository.findManyWithPagination({
      paginationOptions: { page: 1, limit: 10000 },
      filterOptions: query.filterOptions,
      sortOptions: [{ orderBy: 'createdAt', order: 'DESC' }],
    });

    const timestamp = new Date().toISOString().split('T')[0];

    if (query.format === 'json') {
      return {
        data: JSON.stringify(this.mapToExportData(users), null, 2),
        filename: `users-${timestamp}.json`,
        contentType: 'application/json',
      };
    }

    return {
      data: this.toCsv(users),
      filename: `users-${timestamp}.csv`,
      contentType: 'text/csv',
    };
  }

  private mapToExportData(users: User[]) {
    return users.map((user) => ({
      id: user.id,
      username: user.username,
      roleId: user.roleId,
      firstName: user.firstName,
      lastName: user.lastName,
      companyId: user.companyId,
      contactId: user.contactId,
      createdAt: user.createdAt?.toISOString(),
      updatedAt: user.updatedAt?.toISOString(),
    }));
  }

  private toCsv(users: User[]): string {
    const headers = [
      'id',
      'username',
      'roleId',
      'firstName',
      'lastName',
      'companyId',
      'contactId',
      'createdAt',
      'updatedAt',
    ];

    const rows = users.map((user) => [
      escapeCsv(user.id),
      escapeCsv(user.username),
      escapeCsv(user.roleId),
      escapeCsv(user.firstName),
      escapeCsv(user.lastName),
      escapeCsv(user.companyId),
      escapeCsv(user.contactId),
      user.createdAt?.toISOString() ?? '',
      user.updatedAt?.toISOString() ?? '',
    ]);

    return [headers.join(','), ...rows.map((row) => row.join(','))].join('\n');
  }
}
