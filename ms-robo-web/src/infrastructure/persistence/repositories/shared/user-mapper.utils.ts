import { User } from '@core/domain/identity/entities/user.entity';
import { LegacyUser } from '@shared/types';

export function toDomainUser(legacy: LegacyUser): User {
  return User.reconstitute({
    id: legacy.id,
    username: legacy.username,
    password: legacy.password,
    roleId: legacy.roleId,
    firstName: legacy.firstName,
    lastName: legacy.lastName,
    companyId: legacy.companyId,
    contactId: legacy.contactId,
    keycloakSubjectId: legacy.keycloakSubjectId,
    createdAt: legacy.createdAt,
    updatedAt: legacy.updatedAt,
    deletedAt: legacy.deletedAt,
  });
}
