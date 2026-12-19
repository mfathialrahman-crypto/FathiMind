import { isRootReservedAction, type RootReservedAction } from "./sovereign-model";
export type RootDecisionAction = RootReservedAction;
export type RootDecision = {
  protocol: "mfr-sqra-root-v1";
  audience: "mfr-sqra-control-plane";
  root_key_id: string; decision_id: string; nonce: string;
  issued_at: number; expires_at: number; action: RootDecisionAction;
  target: string; payload_sha256: string; policy_version: string; policy_digest: string;
  decision: "approve" | "deny";
};
export type SignedRootDecision = { decision: RootDecision; signature: string };
const encoder = new TextEncoder();
function ownedArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  const owned = new Uint8Array(bytes.byteLength);
  owned.set(bytes);
  return owned.buffer;
}
const b64url = (value: string): Uint8Array => {
  if (!/^[A-Za-z0-9_-]+$/.test(value)) throw new Error("signature_encoding_invalid");
  const normalized = value.replaceAll("-", "+").replaceAll("_", "/");
  return Uint8Array.from(atob(normalized + "=".repeat((4 - normalized.length % 4) % 4)), c => c.charCodeAt(0));
};
export function canonicalJson(value: unknown): string {
  if (value === null || typeof value === "string" || typeof value === "boolean") return JSON.stringify(value);
  if (typeof value === "number") { if (!Number.isFinite(value)) throw new Error("non_finite_number"); return JSON.stringify(value); }
  if (Array.isArray(value)) return "[" + value.map(canonicalJson).join(",") + "]";
  if (typeof value !== "object") throw new Error("decision_payload_invalid");
  const proto = Object.getPrototypeOf(value);
  if (proto !== Object.prototype && proto !== null) throw new Error("decision_payload_invalid");
  const record = value as Record<string, unknown>;
  return "{" + Object.keys(record).sort().map(key => JSON.stringify(key) + ":" + canonicalJson(record[key])).join(",") + "}";
}
export async function verifyRootDecision(
  signed: SignedRootDecision, publicJwk: JsonWebKey,
  expected: { rootKeyId: string; target: string; action: RootDecisionAction; payloadSha256: string; policyVersion: string; policyDigest: string },
  now = Date.now()
): Promise<boolean> {
  try {
    const d = signed.decision;
    if (!d || d.protocol !== "mfr-sqra-root-v1" || d.audience !== "mfr-sqra-control-plane" || !isRootReservedAction(d.action)) return false;
    if (d.root_key_id !== expected.rootKeyId || d.target !== expected.target || d.action !== expected.action) return false;
    if (d.payload_sha256 !== expected.payloadSha256 || d.policy_version !== expected.policyVersion || d.policy_digest !== expected.policyDigest || d.decision !== "approve") return false;
    if (!/^[0-9a-f-]{36}$/i.test(d.decision_id) || !/^[0-9a-f-]{36}$/i.test(d.nonce)) return false;
    if (!Number.isSafeInteger(d.issued_at) || !Number.isSafeInteger(d.expires_at)) return false;
    if (d.expires_at <= now || d.issued_at > now + 30_000 || d.expires_at - d.issued_at > 120_000 || d.issued_at > d.expires_at) return false;
    if (!signed.signature || signed.signature.length > 256) return false;
    const key = await crypto.subtle.importKey("jwk", publicJwk, { name: "ECDSA", namedCurve: "P-256" }, false, ["verify"]);
    return await crypto.subtle.verify({ name: "ECDSA", hash: "SHA-256" }, key, ownedArrayBuffer(b64url(signed.signature)), ownedArrayBuffer(encoder.encode(canonicalJson(d))));
  } catch { return false; }
}

export type RootTrustKey = {
  key_id: string;
  status: "active" | "revoked" | "retired";
  public_jwk: JsonWebKey;
  fingerprint_sha256: string;
  not_before: number;
  revoked_at?: number;
};
export type RootTrustRegistry = { version: 1; keys: RootTrustKey[] };

export async function rootPublicKeyFingerprint(jwk: JsonWebKey): Promise<string> {
  if (jwk.kty !== "EC" || jwk.crv !== "P-256" || typeof jwk.x !== "string" || typeof jwk.y !== "string" || (typeof jwk.d === "string" && jwk.d.length > 0)) {
    throw new Error("root_public_key_invalid");
  }
  const publicMaterial = canonicalJson({ kty: jwk.kty, crv: jwk.crv, x: jwk.x, y: jwk.y });
  const digest = new Uint8Array(await crypto.subtle.digest("SHA-256", encoder.encode(publicMaterial)));
  return Array.from(digest, byte => byte.toString(16).padStart(2, "0")).join("");
}

export async function resolveTrustedRootKey(
  registryJson: string,
  keyId: string,
  now = Date.now()
): Promise<JsonWebKey | null> {
  try {
    const registry = JSON.parse(registryJson) as RootTrustRegistry;
    if (registry.version !== 1 || !Array.isArray(registry.keys) || registry.keys.length > 32) return null;
    const matches = registry.keys.filter(key => key.key_id === keyId);
    if (matches.length !== 1) return null;
    const entry = matches[0]!;
    if (entry.status !== "active" || !Number.isSafeInteger(entry.not_before) || entry.not_before > now) return null;
    if (entry.revoked_at !== undefined && (!Number.isSafeInteger(entry.revoked_at) || entry.revoked_at <= now)) return null;
    if (!/^[0-9a-f]{64}$/.test(entry.fingerprint_sha256)) return null;
    const actual = await rootPublicKeyFingerprint(entry.public_jwk);
    if (actual !== entry.fingerprint_sha256) return null;
    return entry.public_jwk;
  } catch {
    return null;
  }
}

export async function verifyRootDecisionFromRegistry(
  signed: SignedRootDecision,
  registryJson: string,
  expected: { rootKeyId: string; target: string; action: RootDecisionAction; payloadSha256: string; policyVersion: string; policyDigest: string },
  now = Date.now()
): Promise<boolean> {
  const trustedKey = await resolveTrustedRootKey(registryJson, expected.rootKeyId, now);
  if (!trustedKey) return false;
  return verifyRootDecision(signed, trustedKey, expected, now);
}
