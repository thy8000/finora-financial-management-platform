import type { OrganizationRole } from "@/generated/prisma/enums";

export const PERMISSIONS = [
  "dashboard:view",
  "transactions:read",
  "transactions:create",
  "transactions:update",
  "transactions:cancel",
  "accounts:manage",
  "categories:manage",
  "customers:manage",
  "invoices:manage",
  "reports:view",
  "reports:export",
  "members:invite",
  "members:manage",
  "organization:update",
  "organization:delete",
  "billing:manage",
] as const;

export type Permission = (typeof PERMISSIONS)[number];

const MEMBER_PERMISSIONS: readonly Permission[] = [
  "dashboard:view",
  "transactions:read",
  "transactions:create",
  "transactions:update",
  "customers:manage",
  "invoices:manage",
  "reports:view",
];

const ADMIN_PERMISSIONS: readonly Permission[] = [
  ...MEMBER_PERMISSIONS,
  "transactions:cancel",
  "accounts:manage",
  "categories:manage",
  "reports:export",
  "members:invite",
  "organization:update",
];

const OWNER_PERMISSIONS: readonly Permission[] = PERMISSIONS;

const ROLE_PERMISSIONS: Record<OrganizationRole, readonly Permission[]> = {
  OWNER: OWNER_PERMISSIONS,
  ADMIN: ADMIN_PERMISSIONS,
  MEMBER: MEMBER_PERMISSIONS,
};

export function can(role: OrganizationRole, permission: Permission): boolean {
  return ROLE_PERMISSIONS[role].includes(permission);
}

export function getRolePermissions(
  role: OrganizationRole,
): readonly Permission[] {
  return ROLE_PERMISSIONS[role];
}

export class AuthorizationError extends Error {
  constructor(message = "Você não tem permissão para esta operação.") {
    super(message);
    this.name = "AuthorizationError";
  }
}

export function assertCan(
  role: OrganizationRole,
  permission: Permission,
): void {
  if (!can(role, permission)) {
    throw new AuthorizationError();
  }
}
