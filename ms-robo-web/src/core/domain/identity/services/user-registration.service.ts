import type { UserType } from '@persistence/entities/authorization/role.entity';

export interface UserNameInfo {
  firstName?: string | null;
  lastName?: string | null;
  username: string;
}

export interface GeneratedEntityNames {
  agentName: string;
  clientName: string;
  accountName: string;
}

/**
 * Domain service for user registration business logic.
 * Handles name generation and role-based validation.
 * Uses UserType from Role entity to determine entity creation logic.
 */
export class UserRegistrationService {
  /**
   * Check if the userType requires an Agent to be created.
   */
  static isAgentUserType(userType: UserType): boolean {
    return userType === 'agent';
  }

  /**
   * Check if the userType requires a Client to be created.
   */
  static isClientUserType(userType: UserType): boolean {
    return userType === 'client';
  }

  /**
   * Check if the userType is an admin type (no Agent/Client needed).
   */
  static isAdminUserType(userType: UserType): boolean {
    return userType === 'admin';
  }

  /**
   * Generate default entity names from user info.
   * Used when creating Agent, Client, and Account entities.
   */
  static generateEntityNames(user: UserNameInfo): GeneratedEntityNames {
    const fullName =
      [user.firstName, user.lastName].filter(Boolean).join(' ') ||
      user.username;

    return {
      agentName: fullName,
      clientName: fullName,
      accountName: `${fullName} - Primary Account`,
    };
  }

  /**
   * Get the full name of a user.
   */
  static getFullName(user: UserNameInfo): string {
    return (
      [user.firstName, user.lastName].filter(Boolean).join(' ') || user.username
    );
  }
}
