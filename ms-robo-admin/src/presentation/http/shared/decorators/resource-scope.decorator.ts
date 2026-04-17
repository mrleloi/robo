import { SetMetadata } from '@nestjs/common';

export const RESOURCE_SCOPE_KEY = 'resource_scope';

export interface ResourceScopeConfig {
  /**
   * The resource being accessed (e.g., 'holdings', 'portfolios')
   */
  resource: string;

  /**
   * The action being performed (e.g., 'view', 'update', 'export')
   */
  action: string;

  /**
   * The parameter name containing the owner ID (e.g., 'userId', 'clientId')
   */
  ownerIdParam?: string;

  /**
   * Where to find the owner ID
   */
  ownerIdSource?: 'params' | 'query' | 'body';
}

/**
 * Decorator to configure resource scope checking.
 * Used in conjunction with ResourceScopeGuard.
 *
 * @example
 * @RequireResourceScope({ resource: 'holdings', action: 'view', ownerIdParam: 'clientId', ownerIdSource: 'query' })
 * async getHoldings(@Query('clientId') clientId?: number) { ... }
 */
export const RequireResourceScope = (config: ResourceScopeConfig) =>
  SetMetadata(RESOURCE_SCOPE_KEY, config);
