import { describe, expect, it } from "vitest";
import { AUTHORITY_MODEL, AUTONOMOUS_SAFE_CAPABILITIES, ROOT_RESERVED_ACTIONS, isRootReservedAction } from "../src/sovereign-model";

describe("Sovereign authority model", () => {
  it("defines one ordered hierarchy with unique role identifiers", () => {
    const roles = AUTHORITY_MODEL.map(x => x.role);
    expect(new Set(roles).size).toBe(roles.length);
    expect(AUTHORITY_MODEL.map(x => x.level)).toEqual([0, 1, 2, 3, 4, 5, 6]);
  });

  it("reserves strategic and irreversible actions for root authority", () => {
    expect(ROOT_RESERVED_ACTIONS.length).toBe(10);
    expect(isRootReservedAction("merge_main")).toBe(true);
    expect(isRootReservedAction("deploy_production")).toBe(true);
    expect(isRootReservedAction("read")).toBe(false);
    expect(AUTHORITY_MODEL[0]?.may).toContain("authorize_reserved_decisions");
    for (const role of AUTHORITY_MODEL.slice(1)) expect(role.may).not.toContain("authorize_reserved_decisions");
  });

  it("keeps safe autonomous development distinct from reserved actions", () => {
    expect(AUTONOMOUS_SAFE_CAPABILITIES).toContain("isolated_branch_changes");
    expect(AUTONOMOUS_SAFE_CAPABILITIES).toContain("static_analysis");
    expect(AUTONOMOUS_SAFE_CAPABILITIES).not.toContain("deploy_production");
  });
});