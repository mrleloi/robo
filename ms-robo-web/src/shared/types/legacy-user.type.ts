import { Allow } from 'class-validator';
import { Exclude } from 'class-transformer';

/**
 * Legacy User type used by infrastructure layer for TypeORM mapping.
 * This is a simple DTO for database operations.
 *
 * Migration note: Use User entity from @core/domain/identity/entities instead.
 * This type exists only for backward compatibility with existing repository implementations.
 */
export class LegacyUser {
  @Allow()
  id: string;

  @Allow()
  username: string;

  @Exclude()
  password?: string;

  @Allow()
  roleId: string;

  @Allow()
  firstName?: string | null;

  @Allow()
  lastName?: string | null;

  @Allow()
  companyId: string;

  @Allow()
  contactId?: string | null;

  @Allow()
  keycloakSubjectId?: string | null;

  @Allow()
  createdAt: Date;

  @Allow()
  updatedAt: Date;

  @Allow()
  deletedAt?: Date;
}
