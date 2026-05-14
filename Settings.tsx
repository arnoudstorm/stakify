export const DEFAULT_ROLES = {
  OWNER: 'Owner',
  CO_OWNER: 'Co-Owner',
  ADMIN: 'Admin',
  MODERATOR: 'Moderator',
  SUPPORT_STAFF: 'Support Staff',
  BILLING_MANAGER: 'Billing Manager',
  DEVELOPER: 'Developer',
  CUSTOM: 'Custom Role',
} as const;

export type RoleName = typeof DEFAULT_ROLES[keyof typeof DEFAULT_ROLES];

export const PERMISSIONS = {
  VIEW_DASHBOARD: 'view:dashboard',
  MANAGE_BILLING: 'manage:billing',
  MANAGE_USERS: 'manage:users',
  MANAGE_SERVERS: 'manage:servers',
  VIEW_ANALYTICS: 'view:analytics',
  MANAGE_SUPPORT_TICKETS: 'manage:support_tickets',
  ISSUE_REFUNDS: 'issue:refunds',
  MANAGE_COUPONS: 'manage:coupons',
  MANAGE_API_KEYS: 'manage:api_keys',
  VIEW_LOGS: 'view:logs',
  MANAGE_SETTINGS: 'manage:settings',
  USE_DATABASE_TOOLS: 'use:database_tools',
  USE_DEPLOYMENT_TOOLS: 'use:deployment_tools',
  MANAGE_TEAM: 'manage:team',
} as const;

export type Permission = typeof PERMISSIONS[keyof typeof PERMISSIONS];

export const ROLE_PERMISSIONS: Record<RoleName, Permission[]> = {
  [DEFAULT_ROLES.OWNER]: Object.values(PERMISSIONS),
  [DEFAULT_ROLES.CO_OWNER]: Object.values(PERMISSIONS),
  [DEFAULT_ROLES.ADMIN]: Object.values(PERMISSIONS).filter(p => p !== PERMISSIONS.MANAGE_TEAM && p !== PERMISSIONS.MANAGE_SETTINGS),
  [DEFAULT_ROLES.MODERATOR]: [
    PERMISSIONS.VIEW_DASHBOARD,
    PERMISSIONS.MANAGE_USERS,
    PERMISSIONS.MANAGE_SUPPORT_TICKETS,
    PERMISSIONS.VIEW_LOGS
  ],
  [DEFAULT_ROLES.SUPPORT_STAFF]: [
    PERMISSIONS.VIEW_DASHBOARD,
    PERMISSIONS.MANAGE_SUPPORT_TICKETS,
    PERMISSIONS.VIEW_LOGS
  ],
  [DEFAULT_ROLES.BILLING_MANAGER]: [
    PERMISSIONS.VIEW_DASHBOARD,
    PERMISSIONS.MANAGE_BILLING,
    PERMISSIONS.ISSUE_REFUNDS,
    PERMISSIONS.MANAGE_COUPONS
  ],
  [DEFAULT_ROLES.DEVELOPER]: [
    PERMISSIONS.VIEW_DASHBOARD,
    PERMISSIONS.MANAGE_SERVERS,
    PERMISSIONS.VIEW_ANALYTICS,
    PERMISSIONS.MANAGE_API_KEYS,
    PERMISSIONS.VIEW_LOGS,
    PERMISSIONS.USE_DATABASE_TOOLS,
    PERMISSIONS.USE_DEPLOYMENT_TOOLS
  ],
  [DEFAULT_ROLES.CUSTOM]: [], // Customized per user
};

export function hasPermission(userRole: RoleName, permission: Permission, customPermissions: Permission[] = []): boolean {
  if (userRole === DEFAULT_ROLES.CUSTOM) {
    return customPermissions.includes(permission);
  }
  return ROLE_PERMISSIONS[userRole]?.includes(permission) ?? false;
}
