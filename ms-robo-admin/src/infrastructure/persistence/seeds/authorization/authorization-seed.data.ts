import { PermissionScope } from '@core/domain/authorization/value-objects/permission.vo';
import { UserType } from '@core/domain/authorization/entities/role.entity';

/**
 * Permission definition for seeding
 */
export interface PermissionSeed {
  code: string;
  resource: string;
  action: string;
  scope: PermissionScope;
}

/**
 * Role definition for seeding
 */
export interface RoleSeed {
  name: string;
  displayName: string;
  description: string;
  isSystem: boolean;
  userType: UserType;
  permissions: PermissionSeed[];
}

// ============================================================================
// PERMISSION DEFINITIONS
// ============================================================================

/**
 * All available permissions in the system
 * Format: resource:action
 */
export const ALL_PERMISSIONS = {
  // Users
  'users:read': { resource: 'users', action: 'read' },
  'users:create': { resource: 'users', action: 'create' },
  'users:update': { resource: 'users', action: 'update' },
  'users:delete': { resource: 'users', action: 'delete' },
  'users:manage': { resource: 'users', action: 'manage' },

  // Roles
  'roles:read': { resource: 'roles', action: 'read' },
  'roles:create': { resource: 'roles', action: 'create' },
  'roles:update': { resource: 'roles', action: 'update' },
  'roles:delete': { resource: 'roles', action: 'delete' },
  'roles:manage': { resource: 'roles', action: 'manage' },

  // Accounts
  'accounts:read': { resource: 'accounts', action: 'read' },
  'accounts:create': { resource: 'accounts', action: 'create' },
  'accounts:update': { resource: 'accounts', action: 'update' },
  'accounts:delete': { resource: 'accounts', action: 'delete' },
  'accounts:manage': { resource: 'accounts', action: 'manage' },

  // Clients
  'clients:read': { resource: 'clients', action: 'read' },
  'clients:create': { resource: 'clients', action: 'create' },
  'clients:update': { resource: 'clients', action: 'update' },
  'clients:delete': { resource: 'clients', action: 'delete' },
  'clients:manage': { resource: 'clients', action: 'manage' },

  // Holdings
  'holdings:read': { resource: 'holdings', action: 'read' },
  'holdings:manage': { resource: 'holdings', action: 'manage' },

  // Portfolios
  'portfolios:read': { resource: 'portfolios', action: 'read' },
  'portfolios:create': { resource: 'portfolios', action: 'create' },
  'portfolios:update': { resource: 'portfolios', action: 'update' },
  'portfolios:delete': { resource: 'portfolios', action: 'delete' },
  'portfolios:manage': { resource: 'portfolios', action: 'manage' },

  // Portfolio (consolidated - for portfolio request workflows)
  'portfolio:read': { resource: 'portfolio', action: 'read' },
  'portfolio:manage': { resource: 'portfolio', action: 'manage' },
  'portfolio:approve': { resource: 'portfolio', action: 'approve' },
  'portfolio:process': { resource: 'portfolio', action: 'process' },

  // Portfolio Requests
  'portfolio-requests:read': { resource: 'portfolio-requests', action: 'read' },
  'portfolio-requests:create': {
    resource: 'portfolio-requests',
    action: 'create',
  },
  'portfolio-requests:approve': {
    resource: 'portfolio-requests',
    action: 'approve',
  },
  'portfolio-requests:confirm': {
    resource: 'portfolio-requests',
    action: 'confirm',
  },
  'portfolio-requests:manage': {
    resource: 'portfolio-requests',
    action: 'manage',
  },

  // Withdraw Requests
  'withdraw-requests:read': { resource: 'withdraw-requests', action: 'read' },
  'withdraw-requests:create': {
    resource: 'withdraw-requests',
    action: 'create',
  },
  'withdraw-requests:approve': {
    resource: 'withdraw-requests',
    action: 'approve',
  },
  'withdraw-requests:process': {
    resource: 'withdraw-requests',
    action: 'process',
  },
  'withdraw-requests:manage': {
    resource: 'withdraw-requests',
    action: 'manage',
  },

  // Questionnaires
  'questionnaires:read': { resource: 'questionnaires', action: 'read' },
  'questionnaires:submit': { resource: 'questionnaires', action: 'submit' },
  'questionnaires:approve': { resource: 'questionnaires', action: 'approve' },
  'questionnaires:manage': { resource: 'questionnaires', action: 'manage' },

  // Reports
  'reports:read': { resource: 'reports', action: 'read' },
  'reports:export': { resource: 'reports', action: 'export' },
  'reports:manage': { resource: 'reports', action: 'manage' },

  // System Settings
  'settings:read': { resource: 'settings', action: 'read' },
  'settings:update': { resource: 'settings', action: 'update' },
  'settings:manage': { resource: 'settings', action: 'manage' },

  // Import
  'import:read': { resource: 'import', action: 'read' },
  'import:execute': { resource: 'import', action: 'execute' },
  'import:manage': { resource: 'import', action: 'manage' },

  // Super Admin
  '*:*': { resource: '*', action: '*' },
} as const;

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

/**
 * Create a permission seed from a permission code
 */
function perm(code: string, scope: PermissionScope = 'global'): PermissionSeed {
  const def = ALL_PERMISSIONS[code as keyof typeof ALL_PERMISSIONS];
  if (!def) {
    const [resource, action] = code.split(':');
    return { code, resource, action, scope };
  }
  return { code, ...def, scope };
}

// ============================================================================
// ROLE SEED DATA
// ============================================================================

export const roleSeedData: RoleSeed[] = [
  // -------------------------------------------------------------------------
  // USER (End User / Client)
  // -------------------------------------------------------------------------
  {
    name: 'user',
    displayName: 'User',
    description: 'Standard end user with access to own data only',
    isSystem: true,
    userType: 'client',
    permissions: [
      perm('accounts:read', 'own'),
      perm('holdings:read', 'own'),
      perm('portfolios:read', 'own'),
      perm('portfolio-requests:read', 'own'),
      perm('portfolio-requests:create', 'own'),
      perm('withdraw-requests:read', 'own'),
      perm('withdraw-requests:create', 'own'),
      perm('questionnaires:read', 'own'),
      perm('questionnaires:submit', 'own'),
    ],
  },

  // -------------------------------------------------------------------------
  // TRADING REPRESENTATIVE
  // -------------------------------------------------------------------------
  {
    name: 'trading-representative',
    displayName: 'Trading Representative',
    description: 'Sales agent managing client portfolios within their branch',
    isSystem: true,
    userType: 'agent',
    permissions: [
      // Client management within branch
      perm('clients:read', 'branch'),
      perm('clients:create', 'branch'),
      perm('clients:update', 'branch'),
      // Account access within branch
      perm('accounts:read', 'branch'),
      perm('holdings:read', 'branch'),
      // Portfolio management
      perm('portfolios:read', 'branch'),
      perm('portfolios:create', 'branch'),
      perm('portfolios:update', 'branch'),
      // Portfolio workflows (consolidated)
      perm('portfolio:read', 'branch'),
      perm('portfolio:manage', 'branch'),
      perm('portfolio:approve', 'branch'),
      perm('portfolio:process', 'branch'),
      // Requests
      perm('portfolio-requests:read', 'branch'),
      perm('portfolio-requests:create', 'branch'),
      perm('withdraw-requests:read', 'branch'),
      perm('withdraw-requests:create', 'branch'),
      // Questionnaires
      perm('questionnaires:read', 'branch'),
      perm('questionnaires:submit', 'branch'),
      // Reports
      perm('reports:read', 'branch'),
    ],
  },

  // -------------------------------------------------------------------------
  // STAFF
  // -------------------------------------------------------------------------
  {
    name: 'staff',
    displayName: 'Staff',
    description: 'Internal staff with read access to company-wide data',
    isSystem: true,
    userType: 'agent',
    permissions: [
      // Read access to company data
      perm('clients:read', 'company'),
      perm('accounts:read', 'company'),
      perm('holdings:read', 'company'),
      perm('portfolios:read', 'company'),
      perm('portfolio-requests:read', 'company'),
      perm('withdraw-requests:read', 'company'),
      perm('questionnaires:read', 'company'),
      perm('reports:read', 'company'),
      perm('reports:export', 'company'),
    ],
  },

  // -------------------------------------------------------------------------
  // BACK OFFICE USER (Portfolio Manager)
  // -------------------------------------------------------------------------
  {
    name: 'back-office-user',
    displayName: 'Back Office User',
    description: 'Operations staff handling approvals and data management',
    isSystem: true,
    userType: 'admin',
    permissions: [
      // Client and account management
      perm('clients:read', 'company'),
      perm('clients:update', 'company'),
      perm('accounts:read', 'company'),
      perm('accounts:update', 'company'),
      perm('holdings:read', 'company'),
      // Portfolio management
      perm('portfolios:read', 'company'),
      perm('portfolios:update', 'company'),
      // Portfolio workflows (consolidated - for approval/process)
      perm('portfolio:read', 'company'),
      perm('portfolio:approve', 'company'),
      // Portfolio request approval workflows
      perm('portfolio-requests:read', 'company'),
      perm('portfolio-requests:approve', 'company'),
      perm('portfolio-requests:confirm', 'company'),
      // Model portfolio (portfolio templates) management
      perm('portfolio-templates:read', 'company'),
      perm('portfolio-templates:create', 'company'),
      perm('portfolio-templates:update', 'company'),
      // Withdraw request workflows
      perm('withdraw-requests:read', 'company'),
      perm('withdraw-requests:approve', 'company'),
      perm('withdraw-requests:process', 'company'),
      // Funding request approval
      perm('funding-requests:read', 'company'),
      perm('funding-requests:approve', 'company'),
      // Questionnaire approvals
      perm('questionnaires:read', 'company'),
      perm('questionnaires:approve', 'company'),
      // Reports and import
      perm('reports:read', 'company'),
      perm('reports:export', 'company'),
      perm('import:read', 'company'),
      perm('import:execute', 'company'),
    ],
  },

  // -------------------------------------------------------------------------
  // SYSTEM ADMINISTRATOR
  // -------------------------------------------------------------------------
  {
    name: 'system-administrator',
    displayName: 'System Administrator',
    description: 'Full system access with all permissions',
    isSystem: true,
    userType: 'admin',
    permissions: [
      // Super admin wildcard - all permissions
      perm('*:*', 'global'),
    ],
  },
];
