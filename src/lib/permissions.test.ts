import { describe, expect, it } from "vitest";
import { canEditRecord, canOpen, NAV } from "./permissions";

describe("permissions", () => {
  it("keeps departments out of each other's pages", () => {
    expect(canOpen("sales", "/execution/procurement")).toBe(false);
    expect(canOpen("sales", "/technical/commissioning")).toBe(false);
    expect(canOpen("product_execution", "/sales/customers")).toBe(false);
    expect(canOpen("admin", "/users")).toBe(false);
    expect(canOpen("super_admin", "/execution/procurement")).toBe(true);
    expect(canOpen("sales", "/orders/detail")).toBe(true);
  });
  it("lets only the owner edit a department record", () => {
    expect(canEditRecord("sales", "procurement")).toBe(false);
    expect(canEditRecord("sales", "commissioning")).toBe(false);
    expect(canEditRecord("product_execution", "installation")).toBe(true);
    expect(canEditRecord("product_execution", "documents")).toBe(false);
    expect(canEditRecord("super_admin", "documents")).toBe(true);
  });
  it("shows each role only the menu it may open", () => {
    for (const role of ["sales", "technical", "admin", "product_execution"] as const) {
      for (const n of NAV.filter((x) => x.roles.includes(role))) expect(canOpen(role, n.href), `${role} ${n.href}`).toBe(true);
    }
  });
});
