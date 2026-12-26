import { describe, expect, it } from "vitest";
import { canonicalJson, rootPublicKeyFingerprint, resolveTrustedRootKey, verifyRootDecision, verifyRootDecisionFromRegistry, type RootDecision, type SignedRootDecision } from "../src/root-authority";
const expected = { rootKeyId: "root-key-01", target: "mfathialrahman-crypto/FathiMind", action: "merge_main" as const, payloadSha256: "a".repeat(64), policyVersion: "sqra-policy-0.3.0", policyDigest: "c".repeat(64) };
const uuid = () => crypto.randomUUID();
async function fixture(overrides: Partial<RootDecision> = {}) {
  const pair = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
  const publicJwk = await crypto.subtle.exportKey("jwk", pair.publicKey); const now = Date.now();
  const decision: RootDecision = { protocol: "mfr-sqra-root-v1", audience: "mfr-sqra-control-plane", root_key_id: expected.rootKeyId, decision_id: uuid(), nonce: uuid(), issued_at: now, expires_at: now + 60_000, action: expected.action, target: expected.target, payload_sha256: expected.payloadSha256, policy_version: expected.policyVersion, policy_digest: expected.policyDigest, decision: "approve", ...overrides };
  const signature = await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, pair.privateKey, new TextEncoder().encode(canonicalJson(decision)));
  let binary = ""; for (const byte of new Uint8Array(signature)) binary += String.fromCharCode(byte);
  const signed: SignedRootDecision = { decision, signature: btoa(binary).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/u, "") };
  return { signed, publicJwk, privateJwk: await crypto.subtle.exportKey("jwk", pair.privateKey) };
}
describe("SQRA Root Authority signature contract", () => {
  it("accepts a valid decision signed by the pinned P-256 root key", async () => { const f = await fixture(); expect(await verifyRootDecision(f.signed, f.publicJwk, expected)).toBe(true); });
  it("rejects target and action substitution", async () => { const f = await fixture(); expect(await verifyRootDecision(f.signed, f.publicJwk, { ...expected, target: "another/repo" })).toBe(false); expect(await verifyRootDecision(f.signed, f.publicJwk, { ...expected, action: "deploy_production" })).toBe(false); });
  it("rejects payload tampering", async () => { const f = await fixture(); f.signed.decision.payload_sha256 = "b".repeat(64); expect(await verifyRootDecision(f.signed, f.publicJwk, expected)).toBe(false); });
  it("rejects expired, overlong, and future-issued decisions", async () => { const a = await fixture({ issued_at: Date.now() - 180_000, expires_at: Date.now() - 1 }); const b = await fixture({ issued_at: Date.now(), expires_at: Date.now() + 180_000 }); const c = await fixture({ issued_at: Date.now() + 60_000, expires_at: Date.now() + 90_000 }); expect(await verifyRootDecision(a.signed, a.publicJwk, expected)).toBe(false); expect(await verifyRootDecision(b.signed, b.publicJwk, expected)).toBe(false); expect(await verifyRootDecision(c.signed, c.publicJwk, expected)).toBe(false); });
  it("rejects denial decisions and mismatched root key identifiers", async () => { const a = await fixture({ decision: "deny" }); const b = await fixture(); expect(await verifyRootDecision(a.signed, a.publicJwk, expected)).toBe(false); expect(await verifyRootDecision(b.signed, b.publicJwk, { ...expected, rootKeyId: "other-key" })).toBe(false); });

  it("accepts only a matching active key from the pinned registry", async () => {
    const f = await fixture();
    const registry = JSON.stringify({ version: 1, keys: [{
      key_id: expected.rootKeyId, status: "active", public_jwk: f.publicJwk,
      fingerprint_sha256: await rootPublicKeyFingerprint(f.publicJwk), not_before: Date.now() - 1000
    }] });
    expect(await resolveTrustedRootKey(registry, expected.rootKeyId)).toEqual(f.publicJwk);
    expect(await verifyRootDecisionFromRegistry(f.signed, registry, expected)).toBe(true);
  });
  it("rejects a caller-generated key absent from the trusted registry", async () => {
    const f = await fixture();
    expect(await verifyRootDecisionFromRegistry(f.signed, JSON.stringify({ version: 1, keys: [] }), expected)).toBe(false);
  });
  it("rejects revoked, retired, future, duplicated, and fingerprint-substituted keys", async () => {
    const f = await fixture();
    const fingerprint = await rootPublicKeyFingerprint(f.publicJwk);
    const entry = { key_id: expected.rootKeyId, status: "active", public_jwk: f.publicJwk, fingerprint_sha256: fingerprint, not_before: Date.now() - 1000 };
    const registry = (keys: unknown[]) => JSON.stringify({ version: 1, keys });
    expect(await resolveTrustedRootKey(registry([{ ...entry, status: "revoked" }]), expected.rootKeyId)).toBeNull();
    expect(await resolveTrustedRootKey(registry([{ ...entry, status: "retired" }]), expected.rootKeyId)).toBeNull();
    expect(await resolveTrustedRootKey(registry([{ ...entry, not_before: Date.now() + 60_000 }]), expected.rootKeyId)).toBeNull();
    expect(await resolveTrustedRootKey(registry([entry, entry]), expected.rootKeyId)).toBeNull();
    expect(await resolveTrustedRootKey(registry([{ ...entry, fingerprint_sha256: "0".repeat(64) }]), expected.rootKeyId)).toBeNull();
  });
  it("rejects private key material in the trust registry", async () => {
    const f = await fixture();
    const privateKey = { ...f.publicJwk, d: f.privateJwk.d };
    const registry = JSON.stringify({ version: 1, keys: [{
      key_id: expected.rootKeyId, status: "active", public_jwk: privateKey,
      fingerprint_sha256: "0".repeat(64), not_before: Date.now() - 1000
    }] });
    expect(await resolveTrustedRootKey(registry, expected.rootKeyId)).toBeNull();
  });
  it("fails closed when the trust registry cannot be read", async () => {
    const f = await fixture();
    expect(await resolveTrustedRootKey("{", expected.rootKeyId)).toBeNull();
    expect(await resolveTrustedRootKey("", expected.rootKeyId)).toBeNull();
    expect(await resolveTrustedRootKey("null", expected.rootKeyId)).toBeNull();
    expect(await resolveTrustedRootKey(JSON.stringify({ version: 2, keys: [] }), expected.rootKeyId)).toBeNull();
    const overflow = Array.from({ length: 33 }, () => ({ key_id: "other", status: "active" }));
    expect(await resolveTrustedRootKey(JSON.stringify({ version: 1, keys: overflow }), expected.rootKeyId)).toBeNull();
    expect(await verifyRootDecisionFromRegistry(f.signed, "{", expected)).toBe(false);
  });
  it("fails closed on a non-finite number and a malformed signature", async () => {
    expect(() => canonicalJson(Number.NaN)).toThrow(/non_finite_number/);
    const f = await fixture();
    f.signed.signature = "%%%";
    expect(await verifyRootDecision(f.signed, f.publicJwk, expected)).toBe(false);
  });
});
