import { LegacyUser } from '@shared/types';
import { UserEntity } from '@persistence/entities/identity/user.entity';

export class UserMapper {
  static toDomain(raw: UserEntity): LegacyUser {
    const domainEntity = new LegacyUser();
    domainEntity.id = raw.id;
    domainEntity.username = raw.username;
    domainEntity.password = raw.password;
    domainEntity.keycloakSubjectId = raw.keycloakSubjectId;
    domainEntity.email = raw.email;
    domainEntity.referenceId = raw.referenceId;
    domainEntity.firstName = raw.firstName;
    domainEntity.lastName = raw.lastName;
    domainEntity.roleId = raw.roleId;
    domainEntity.companyId = raw.companyId;
    domainEntity.contactId = raw.contactId;
    domainEntity.createdAt = raw.createdAt;
    domainEntity.updatedAt = raw.updatedAt;
    domainEntity.deletedAt = raw.deletedAt ?? undefined;
    return domainEntity;
  }

  static toPersistence(domainEntity: LegacyUser): UserEntity {
    const persistenceEntity = new UserEntity();
    if (domainEntity.id) {
      persistenceEntity.id = domainEntity.id;
    }
    persistenceEntity.username = domainEntity.username;
    persistenceEntity.password = domainEntity.password;
    persistenceEntity.keycloakSubjectId =
      domainEntity.keycloakSubjectId ?? null;
    persistenceEntity.email = domainEntity.email ?? null;
    persistenceEntity.referenceId = domainEntity.referenceId ?? null;
    persistenceEntity.firstName = domainEntity.firstName ?? null;
    persistenceEntity.lastName = domainEntity.lastName ?? null;
    persistenceEntity.roleId = domainEntity.roleId;
    persistenceEntity.companyId = domainEntity.companyId;
    persistenceEntity.contactId = domainEntity.contactId ?? null;
    persistenceEntity.createdAt = domainEntity.createdAt;
    persistenceEntity.updatedAt = domainEntity.updatedAt;
    persistenceEntity.deletedAt = domainEntity.deletedAt ?? null;
    return persistenceEntity;
  }
}
