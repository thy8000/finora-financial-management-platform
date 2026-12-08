import { describe, expect, it } from "vitest";

import { pickActiveMembership } from "@/server/organizations/resolve";

describe("pickActiveMembership", () => {
  const memberships = [
    { organizationId: "org-a", role: "OWNER" },
    { organizationId: "org-b", role: "MEMBER" },
  ];

  it("retorna null sem memberships", () => {
    expect(pickActiveMembership([], "org-a")).toBeNull();
  });

  it("escolhe a organização do cookie quando o usuário participa", () => {
    expect(pickActiveMembership(memberships, "org-b")?.organizationId).toBe(
      "org-b",
    );
  });

  it("faz fallback para a primeira quando o cookie é inválido", () => {
    expect(
      pickActiveMembership(memberships, "org-de-outro-tenant")?.organizationId,
    ).toBe("org-a");
    expect(pickActiveMembership(memberships, null)?.organizationId).toBe(
      "org-a",
    );
  });
});
