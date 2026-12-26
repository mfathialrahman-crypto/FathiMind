import { describe, expect, it } from "vitest";
import { canonicalJson, verifyRootDecision, type RootDecision, type SignedRootDecision } from "../src/root-authority";
const expected = { rootKeyId: "root-key-01", target: "mfathialrahman-crypto/FathiMind", action: "merge_main" as const, payloadSha256: "a".repeat(64), policyVersion: "sqra-policy-0.3.0" };
const uuid = () => crypto.randomUUID();
async function fixture(overrides: Partial<RootDecision> = {}) {
  const pair = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
  const publicJwk = await crypto.subtle.exportKey("jwk", pair.publicKey); const now = Date.now();
  const decision: RootDecision = { protocol: "mfr-sqra-root-v1", audience: "mfr-sqra-control-plane", root_key_id: expected.rootKeyId, decision_id: uuid(), nonce: uuid(), issued_at: now, expires_at: now + 60_000, action: expected.action, target: expected.target, payload_sha256: expected.payloadSha256, policy_version: expected.policyVersion, decision: "approve", ...overrides };
  const signature = await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, pair.privateKey, new TextEncoder().encode(canonicalJson(decision)));
  let binary = ""; for (const byte of new Uint8Array(signature)) binary += String.fromCharCode(byte);
  const signed: SignedRootDecision = { decision, signature: btoa(binary).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/u, "") };
  return { signed, publicJwk };
}
describe("SQRA Root Authority signature contract", () => {
  it("accepts a valid decision signed by the pinned P-256 root key", async () => { const f = await fixture(); expect(await verifyRootDecision(f.signed, f.publicJwk, expected)).toBe(true); });
  it("rejects target and action substitution", async () => { const f = await fixture(); expect(await verifyRootDecision(f.signed, f.publicJwk, { ...expected, target: "another/repo" })).toBe(false); expect(await verifyRootDecision(f.signed, f.publicJwk, { ...expected, action: "deploy_production" })).toBe(false); });
  it("rejects payload tampering", async () => { const f = await fixture(); f.signed.decision.payload_sha256 = "b".repeat(64); expect(await verifyRootDecision(f.signed, f.publicJwk, expected)).toBe(false); });
  it("rejects expired, overlong, and future-issued decisions", async () => { const a = await fixture({ issued_at: Date.now() - 180_000, expires_at: Date.now() - 1 }); const b = await fixture({ issued_at: Date.now(), expires_at: Date.now() + 180_000 }); const c = await fixture({ issued_at: Date.now() + 60_000, expires_at: Date.now() + 90_000 }); expect(await verifyRootDecision(a.signed, a.publicJwk, expected)).toBe(false); expect(await verifyRootDecision(b.signed, b.publicJwk, expected)).toBe(false); expect(await verifyRootDecision(c.signed, c.publicJwk, expected)).toBe(false); });
  it("rejects denial decisions and mismatched root key identifiers", async () => { const a = await fixture({ decision: "deny" }); const b = await fixture(); expect(await verifyRootDecision(a.signed, a.publicJwk, expected)).toBe(false); expect(await verifyRootDecision(b.signed, b.publicJwk, { ...expected, rootKeyId: "other-key" })).toBe(false); });
});