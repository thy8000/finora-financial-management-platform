export function pickActiveMembership<T extends { organizationId: string }>(
  memberships: readonly T[],
  selectedOrganizationId?: string | null,
): T | null {
  if (memberships.length === 0) {
    return null;
  }

  return (
    memberships.find(
      (membership) => membership.organizationId === selectedOrganizationId,
    ) ?? memberships[0]
  );
}
