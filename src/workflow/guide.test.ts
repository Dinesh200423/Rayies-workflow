import { describe, expect, it } from "vitest";
import { GLOSSARY, ROLE_GUIDE, STAGE_GUIDE } from "./guide";
import { ROLES, STAGES } from "./config";

describe("beginner guide content", () => {
  it("explains every stage and every role", () => {
    for (const s of STAGES) {
      expect(STAGE_GUIDE[s.id]?.what.length, `stage ${s.id} what`).toBeGreaterThan(10);
      expect(STAGE_GUIDE[s.id]?.todo.length, `stage ${s.id} todo`).toBeGreaterThan(10);
    }
    for (const r of ROLES) expect(ROLE_GUIDE[r].steps.length).toBeGreaterThanOrEqual(3);
  });
  it("has unique glossary terms", () => {
    expect(new Set(GLOSSARY.map((g) => g.term)).size).toBe(GLOSSARY.length);
  });
});
