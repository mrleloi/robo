/**
 * Type-safe permission codes for use with @RequirePermission decorator
 *
 * @example
 * ```typescript
 * import { Permissions } from '@shared/constants/permissions';
 *
 * @RequirePermission(Permissions.USERS_MANAGE)
 * @Get()
 * async getUsers() { ... }
 * ```
 */
export const Permissions = {
  // Users
  USERS_READ: 'users:read',
  USERS_CREATE: 'users:create',
  USERS_UPDATE: 'users:update',
  USERS_DELETE: 'users:delete',
  USERS_MANAGE: 'users:manage',

  // Roles
  ROLES_READ: 'roles:read',
  ROLES_CREATE: 'roles:create',
  ROLES_UPDATE: 'roles:update',
  ROLES_DELETE: 'roles:delete',
  ROLES_MANAGE: 'roles:manage',

  // Accounts
  ACCOUNTS_READ: 'accounts:read',
  ACCOUNTS_CREATE: 'accounts:create',
  ACCOUNTS_UPDATE: 'accounts:update',
  ACCOUNTS_DELETE: 'accounts:delete',
  ACCOUNTS_MANAGE: 'accounts:manage',

  // Account Groups
  ACCOUNT_GROUPS_READ: 'account-groups:read',
  ACCOUNT_GROUPS_CREATE: 'account-groups:create',
  ACCOUNT_GROUPS_UPDATE: 'account-groups:update',
  ACCOUNT_GROUPS_DELETE: 'account-groups:delete',
  ACCOUNT_GROUPS_MANAGE: 'account-groups:manage',

  // Clients
  CLIENTS_READ: 'clients:read',
  CLIENTS_CREATE: 'clients:create',
  CLIENTS_UPDATE: 'clients:update',
  CLIENTS_DELETE: 'clients:delete',
  CLIENTS_MANAGE: 'clients:manage',

  // Holdings
  HOLDINGS_READ: 'holdings:read',
  HOLDINGS_MANAGE: 'holdings:manage',

  // Portfolios
  PORTFOLIOS_READ: 'portfolios:read',
  PORTFOLIOS_CREATE: 'portfolios:create',
  PORTFOLIOS_UPDATE: 'portfolios:update',
  PORTFOLIOS_DELETE: 'portfolios:delete',
  PORTFOLIOS_MANAGE: 'portfolios:manage',

  // Portfolio (consolidated - for portfolio request workflows)
  PORTFOLIO_READ: 'portfolio:read',
  PORTFOLIO_MANAGE: 'portfolio:manage',
  PORTFOLIO_APPROVE: 'portfolio:approve',
  PORTFOLIO_PROCESS: 'portfolio:process',

  // Portfolio Requests
  PORTFOLIO_REQUESTS_READ: 'portfolio-requests:read',
  PORTFOLIO_REQUESTS_CREATE: 'portfolio-requests:create',
  PORTFOLIO_REQUESTS_APPROVE: 'portfolio-requests:approve',
  PORTFOLIO_REQUESTS_CONFIRM: 'portfolio-requests:confirm',
  PORTFOLIO_REQUESTS_MANAGE: 'portfolio-requests:manage',

  // Withdraw Requests
  WITHDRAW_REQUESTS_READ: 'withdraw-requests:read',
  WITHDRAW_REQUESTS_CREATE: 'withdraw-requests:create',
  WITHDRAW_REQUESTS_APPROVE: 'withdraw-requests:approve',
  WITHDRAW_REQUESTS_PROCESS: 'withdraw-requests:process',
  WITHDRAW_REQUESTS_MANAGE: 'withdraw-requests:manage',

  // Funding Requests
  FUNDING_REQUESTS_READ: 'funding-requests:read',
  FUNDING_REQUESTS_CREATE: 'funding-requests:create',
  FUNDING_REQUESTS_APPROVE: 'funding-requests:approve',
  FUNDING_REQUESTS_MANAGE: 'funding-requests:manage',

  // Questionnaires
  QUESTIONNAIRES_READ: 'questionnaires:read',
  QUESTIONNAIRES_SUBMIT: 'questionnaires:submit',
  QUESTIONNAIRES_APPROVE: 'questionnaires:approve',
  QUESTIONNAIRES_MANAGE: 'questionnaires:manage',

  // Reports
  REPORTS_READ: 'reports:read',
  REPORTS_EXPORT: 'reports:export',
  REPORTS_MANAGE: 'reports:manage',

  // System Settings
  SETTINGS_READ: 'settings:read',
  SETTINGS_UPDATE: 'settings:update',
  SETTINGS_MANAGE: 'settings:manage',

  // Import
  IMPORT_READ: 'import:read',
  IMPORT_EXECUTE: 'import:execute',
  IMPORT_MANAGE: 'import:manage',

  // Instruments
  INSTRUMENTS_READ: 'instruments:read',
  INSTRUMENTS_CREATE: 'instruments:create',
  INSTRUMENTS_UPDATE: 'instruments:update',
  INSTRUMENTS_DELETE: 'instruments:delete',
  INSTRUMENTS_MANAGE: 'instruments:manage',

  // Portfolio Templates
  PORTFOLIO_TEMPLATES_READ: 'portfolio-templates:read',
  PORTFOLIO_TEMPLATES_CREATE: 'portfolio-templates:create',
  PORTFOLIO_TEMPLATES_UPDATE: 'portfolio-templates:update',
  PORTFOLIO_TEMPLATES_DELETE: 'portfolio-templates:delete',
  PORTFOLIO_TEMPLATES_MANAGE: 'portfolio-templates:manage',

  // Orders / Trading
  ORDERS_READ: 'orders:read',
  ORDERS_MANAGE: 'orders:manage',

  // Super Admin
  ALL: '*:*',
} as const;

/**
 * Type representing all valid permission codes
 */
export type PermissionCode = (typeof Permissions)[keyof typeof Permissions];
