import { LegacyUser } from './legacy-user.type';

/**
 * Legacy Session type used by infrastructure layer for TypeORM mapping.
 * This is a simple DTO for database operations.
 *
 * Migration note: Use Session entity from @core/domain/identity/entities instead.
 * This type exists only for backward compatibility with existing repository implementations.
 */
export class LegacySession {
  id: string;
  user: LegacyUser;
  hash: string;
  createdAt: Date;
  updatedAt: Date;
  deletedAt: Date;
}
