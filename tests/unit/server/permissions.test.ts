import { describe, expect, it } from "vitest";

import { can, PERMISSIONS } from "@/server/permissions";

describe("RBAC", () => {
  it("OWNER possui todas as permissões", () => {
    for (const permission of PERMISSIONS) {
      expect(can("OWNER", permission)).toBe(true);
    }
  });

  it("ADMIN cancela transações e convida membros", () => {
    expect(can("ADMIN", "transactions:cancel")).toBe(true);
    expect(can("ADMIN", "members:invite")).toBe(true);
    expect(can("ADMIN", "organization:update")).toBe(true);
  });

  it("ADMIN não gerencia assinatura nem altera papéis", () => {
    expect(can("ADMIN", "billing:manage")).toBe(false);
    expect(can("ADMIN", "members:manage")).toBe(false);
    expect(can("ADMIN", "organization:delete")).toBe(false);
  });

  it("MEMBER cria e edita transações, mas não cancela", () => {
    expect(can("MEMBER", "transactions:create")).toBe(true);
    expect(can("MEMBER", "transactions:update")).toBe(true);
    expect(can("MEMBER", "transactions:cancel")).toBe(false);
  });

  it("MEMBER não convida membros nem gerencia a organização", () => {
    expect(can("MEMBER", "members:invite")).toBe(false);
    expect(can("MEMBER", "members:manage")).toBe(false);
    expect(can("MEMBER", "organization:update")).toBe(false);
  });
});
