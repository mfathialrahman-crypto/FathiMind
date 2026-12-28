import { DurableObject } from "cloudflare:workers";
import { verifyRootDecisionFromRegistry, type SignedRootDecision } from "./root-authority";
import { isRootReservedAction } from "./sovereign-model";

const enc = new TextEncoder();
const dec = new TextDecoder();
const MAX_BODY = 16 * 1024;
const ACTIONS = new Set(["read", "write", "send", "delete", "transfer"]);
const VERIFIER_ID = "sqra-destination-readback-v2";

type Json = null | boolean | number | string | Json[] | { [key: string]: Json };
type Env = { POLICY_JSON: string; AGENT_TOKEN_HASHES: string; OPERATOR_TOKEN_HASHES: string; PERMIT_SIGNING_SECRET: string; ROOT_TRUST_REGISTRY_JSON: string; SQRA_TEST_MODE: string };
type Policy = {
  version: string; request_ttl_seconds: number; permit_ttl_seconds: number;
  agents: Record<string, { actions: string[]; destinations: string[]; classifications: string[] }>;
  destination_classification: Record<string, "public" | "internal" | "confidential" | "restricted">;
  auto_approve_actions: string[]; auto_approve_classifications: string[]; operator_approval_actions: string[];
};
type RequestRow = {
  request_id: string; client_request_id: string; agent_id: string; action: string; destination: string;
  payload_hash: string; policy_version: string; policy_hash: string; data_classification: string; risk_tier: string; state: string; created_at: number; expires_at: number;
  approved_by: string | null; approved_at: number | null; consumed_at: number | null;
  receipt_id: string | null; verifier_id: string | null; failure_code: string | null;
};
type Claims = {
  iss: "mfr-sqra-policy-gate"; aud: "mfr-sqra-sandbox"; request_id: string; agent_id: string;
  action: string; destination: string; payload_hash: string; policy_version: string;
  nonce: string; issued_at: number; expires_at: number;
};
type Receipt = { receipt_id: string; request_id: string; action: string; destination: string; payload_hash: string; effect_digest: string; created_at: number };
type Evidence = { event_id: string; type: string; actor: string; request_id: string; occurred_at: number; details: Record<string, unknown> };

const respond = (value: unknown, status = 200) => new Response(JSON.stringify(value), {
  status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "x-content-type-options": "nosniff" }
});
const reject = (error: string, status: number, extra: Record<string, unknown> = {}) => respond({ error, ...extra }, status);
const toHex = (b: Uint8Array) => Array.from(b, x => x.toString(16).padStart(2, "0")).join("");
async function sha(value: string): Promise<string> {
  return toHex(new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode(value))));
}
function safeEqual(a: string, b: string): boolean {
  if (!/^[0-9a-f]{64}$/i.test(a) || !/^[0-9a-f]{64}$/i.test(b)) return false;
  let diff = 0;
  for (let i = 0; i < 64; i++) diff |= a.toLowerCase().charCodeAt(i) ^ b.toLowerCase().charCodeAt(i);
  return diff === 0;
}
function canonical(v: Json): string {
  if (v === null || typeof v === "string" || typeof v === "boolean") return JSON.stringify(v);
  if (typeof v === "number") { if (!Number.isFinite(v)) throw new Error("non_finite_number"); return JSON.stringify(v); }
  if (Array.isArray(v)) return "[" + v.map(canonical).join(",") + "]";
  const proto = Object.getPrototypeOf(v);
  if (proto !== Object.prototype && proto !== null) throw new Error("invalid_object_type");
  return "{" + Object.keys(v).sort().map(k => JSON.stringify(k) + ":" + canonical(v[k]!)).join(",") + "}";
}
function b64(b: Uint8Array): string {
  let s = ""; for (const x of b) s += String.fromCharCode(x);
  return btoa(s).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/u, "");
}
function unb64(s: string): Uint8Array {
  const v = s.replaceAll("-", "+").replaceAll("_", "/");
  return Uint8Array.from(atob(v + "=".repeat((4 - v.length % 4) % 4)), c => c.charCodeAt(0));
}
async function sign(secret: string, c: Claims): Promise<string> {
  const body = b64(enc.encode(canonical(c as unknown as Json)));
  const key = await crypto.subtle.importKey("raw", enc.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = b64(new Uint8Array(await crypto.subtle.sign("HMAC", key, enc.encode(body))));
  return body + "." + sig;
}
function ownedArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  const owned = new Uint8Array(bytes.byteLength);
  owned.set(bytes);
  return owned.buffer;
}
async function verify(secret: string, token: string): Promise<Claims | null> {
  const p = token.split(".");
  if (p.length !== 2) return null;
  try {
    const key = await crypto.subtle.importKey("raw", ownedArrayBuffer(enc.encode(secret)), { name: "HMAC", hash: "SHA-256" }, false, ["verify"]);
    if (!await crypto.subtle.verify("HMAC", key, ownedArrayBuffer(unb64(p[1]!)), ownedArrayBuffer(enc.encode(p[0]!)))) return null;
    const c = JSON.parse(dec.decode(unb64(p[0]!))) as Claims;
    if (c.iss !== "mfr-sqra-policy-gate" || c.aud !== "mfr-sqra-sandbox" || !c.request_id || !c.nonce || !Number.isFinite(c.expires_at) || c.expires_at <= Date.now()) return null;
    return c;
  } catch { return null; }
}
async function readBody(req: Request): Promise<Record<string, unknown>> {
  const declared = Number(req.headers.get("content-length") || 0);
  if (declared > MAX_BODY || !req.body) throw new Error(declared > MAX_BODY ? "body_too_large" : "empty_body");
  const reader = req.body.getReader(), parts: Uint8Array[] = [];
  let size = 0;
  try {
    while (true) {
      const r = await reader.read();
      if (r.done) break;
      size += r.value.byteLength;
      if (size > MAX_BODY) { await reader.cancel(); throw new Error("body_too_large"); }
      parts.push(r.value);
    }
  } finally { reader.releaseLock(); }
  const all = new Uint8Array(size); let offset = 0;
  for (const p of parts) { all.set(p, offset); offset += p.length; }
  const data: unknown = JSON.parse(dec.decode(all));
  if (!data || typeof data !== "object" || Array.isArray(data)) throw new Error("json_object_required");
  return data as Record<string, unknown>;
}
function bearer(req: Request): string | null {
  const h = req.headers.get("authorization");
  if (!h?.startsWith("Bearer ")) return null;
  const t = h.slice(7).trim();
  return t.length >= 24 && t.length <= 512 ? t : null;
}
async function authenticateAgent(req: Request, env: Env): Promise<string | null> {
  const token = bearer(req);
  if (!token || !env.AGENT_TOKEN_HASHES) return null;
  try {
    const m = JSON.parse(env.AGENT_TOKEN_HASHES) as Record<string, string>;
    const candidate = await sha(token);
    for (const [id, hash] of Object.entries(m)) if (safeEqual(candidate, hash)) return id;
  } catch { return null; }
  return null;
}
async function authenticateOperator(req: Request, env: Env): Promise<string | null> {
  const t = bearer(req);
  if (!t || !env.OPERATOR_TOKEN_HASHES) return null;
  try {
    const principals = JSON.parse(env.OPERATOR_TOKEN_HASHES) as Record<string, string>;
    const candidate = await sha(t);
    for (const [id, hash] of Object.entries(principals)) if (/^[a-zA-Z0-9._:@-]{3,128}$/.test(id) && safeEqual(candidate, hash)) return id;
  } catch { return null; }
  return null;
}
function getPolicy(env: Env): Policy {
  const p = JSON.parse(env.POLICY_JSON) as Policy;
  if (!p.version || !p.agents || !p.destination_classification || !Array.isArray(p.auto_approve_actions) || !Array.isArray(p.auto_approve_classifications) || !Array.isArray(p.operator_approval_actions)) throw new Error("policy_invalid");
  if (!Number.isInteger(p.request_ttl_seconds) || p.request_ttl_seconds < 30 || p.request_ttl_seconds > 3600 ||
      !Number.isInteger(p.permit_ttl_seconds) || p.permit_ttl_seconds < 5 || p.permit_ttl_seconds > 60) throw new Error("policy_ttl_invalid");
  return p;
}
function list<T>(cursor: { toArray(): T[] }): T[] { return cursor.toArray(); }
function makeEvent(id: string, type: string, actor: string, requestId: string, details: Record<string, unknown> = {}): Evidence {
  return { event_id: id, type, actor, request_id: requestId, occurred_at: Date.now(), details };
}
function publicRequest(r: RequestRow): Record<string, unknown> {
  return {
    request_id: r.request_id, client_request_id: r.client_request_id, agent_id: r.agent_id,
    action: r.action, destination: r.destination, payload_hash: r.payload_hash,
    policy_version: r.policy_version, policy_hash: r.policy_hash, data_classification: r.data_classification, risk_tier: r.risk_tier, state: r.state, created_at: r.created_at,
    expires_at: r.expires_at, approved_by: r.approved_by, approved_at: r.approved_at,
    consumed_at: r.consumed_at, receipt_id: r.receipt_id, verifier_id: r.verifier_id,
    failure_code: r.failure_code
  };
}
type EvidenceExportContext = { exports: { EvidenceVault: { getByName(name: string): { fetch(request: Request): Promise<Response> } } } };
async function writeEvidence(ctx: EvidenceExportContext, e: Evidence): Promise<void> {
  const vault = ctx.exports.EvidenceVault.getByName("sqra-evidence-v1");
  const r = await vault.fetch(new Request("https://vault.internal/append", {
    method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(e)
  }));
  if (!r.ok) throw new Error("evidence_vault_unavailable");
}

export class EvidenceVault extends DurableObject<Env> {
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    ctx.storage.sql.exec("CREATE TABLE IF NOT EXISTS evidence (seq INTEGER PRIMARY KEY AUTOINCREMENT, event_id TEXT UNIQUE NOT NULL, body TEXT NOT NULL, prev TEXT NOT NULL, hash TEXT NOT NULL)");
  }
  async fetch(req: Request): Promise<Response> {
    const u = new URL(req.url);
    if (req.method === "POST" && u.pathname === "/append") {
      let e: Record<string, unknown>;
      try { e = await readBody(req); } catch (x) { return reject(x instanceof Error ? x.message : "invalid_body", 400); }
      for (const k of ["event_id", "type", "actor", "request_id"]) if (typeof e[k] !== "string" || !(e[k] as string).length) return reject("invalid_evidence_event", 400);
      return this.ctx.blockConcurrencyWhile(async () => {
        const body = canonical(e as Json);
        const old = list(this.ctx.storage.sql.exec<{ body: string; hash: string }>("SELECT body,hash FROM evidence WHERE event_id=?", e.event_id as string))[0];
        if (old) return old.body === body ? respond({ duplicate: true, hash: old.hash }) : reject("evidence_event_conflict", 409);
        const tail = list(this.ctx.storage.sql.exec<{ seq: number; hash: string }>("SELECT seq,hash FROM evidence ORDER BY seq DESC LIMIT 1"))[0];
        const prev = tail?.hash || "0".repeat(64);
        const hash = await sha(prev + "\n" + body);
        this.ctx.storage.transactionSync(() => {
          this.ctx.storage.sql.exec("INSERT INTO evidence(event_id,body,prev,hash) VALUES(?,?,?,?)", e.event_id as string, body, prev, hash);
        });
        return respond({ appended: true, seq: (tail?.seq || 0) + 1, hash }, 201);
      });
    }
    if (req.method === "GET" && u.pathname === "/events") return this.ctx.blockConcurrencyWhile(async () => {
      const all = list(this.ctx.storage.sql.exec<{ seq: number; body: string; prev: string; hash: string }>("SELECT seq,body,prev,hash FROM evidence ORDER BY seq"));
      let prev = "0".repeat(64), verified = true;
      for (const e of all) {
        const expected = await sha(prev + "\n" + e.body);
        if (e.prev !== prev || e.hash !== expected) verified = false;
        prev = e.hash;
      }
      return respond({ verified, total: all.length, head_hash: prev, events: all.slice(-100).reverse().map(e => ({ seq: e.seq, ...JSON.parse(e.body), previous_hash: e.prev, event_hash: e.hash })) });
    });
    return reject("not_found", 404);
  }
}

export class SandboxLedger extends DurableObject<Env> {
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    ctx.storage.sql.exec("CREATE TABLE IF NOT EXISTS ledger_effects(request_id TEXT PRIMARY KEY, nonce TEXT UNIQUE NOT NULL, receipt TEXT NOT NULL)");
  }
  async fetch(req: Request): Promise<Response> {
    const u = new URL(req.url);
    if (req.method === "POST" && u.pathname === "/apply") {
      let b: Record<string, unknown>; try { b = await readBody(req); } catch (x) { return reject(x instanceof Error ? x.message : "invalid_body", 400); }
      if (typeof b.permit !== "string") return reject("permit_required", 401);
      const c = await verify(this.env.PERMIT_SIGNING_SECRET, b.permit);
      if (!c || c.destination !== "sandbox:ledger" || !ACTIONS.has(c.action)) return reject("permit_invalid", 403);
      return this.ctx.blockConcurrencyWhile(async () => {
        const old = list(this.ctx.storage.sql.exec<{ receipt: string }>("SELECT receipt FROM ledger_effects WHERE request_id=?", c.request_id))[0];
        if (old) { const receipt = JSON.parse(old.receipt) as Receipt; return receipt.payload_hash === c.payload_hash && receipt.action === c.action ? respond({ receipt, replay: true }) : reject("idempotency_conflict", 409); }
        const receipt: Receipt = { receipt_id: crypto.randomUUID(), request_id: c.request_id, action: c.action, destination: c.destination, payload_hash: c.payload_hash, effect_digest: await sha(c.request_id + "|" + c.action + "|" + c.payload_hash + "|" + c.nonce), created_at: Date.now() };
        this.ctx.storage.transactionSync(() => this.ctx.storage.sql.exec("INSERT INTO ledger_effects(request_id,nonce,receipt) VALUES(?,?,?)", c.request_id, c.nonce, JSON.stringify(receipt)));
        return respond({ receipt }, 201);
      });
    }
    const receiptId = u.pathname.startsWith("/receipts/") ? u.pathname.slice("/receipts/".length) : "";
    if (req.method === "GET" && /^[0-9a-f-]{36}$/i.test(receiptId)) { const old = list(this.ctx.storage.sql.exec<{ receipt: string }>("SELECT receipt FROM ledger_effects WHERE request_id=?", receiptId))[0]; return old ? respond({ receipt: JSON.parse(old.receipt) }) : reject("receipt_not_found", 404); }
    return reject("not_found", 404);
  }
}

export class SandboxExecutor extends DurableObject<Env> {
  constructor(ctx: DurableObjectState, env: Env) { super(ctx, env); }
  async fetch(req: Request): Promise<Response> {
    const u = new URL(req.url);
    if (req.method === "POST" && u.pathname === "/execute") {
      let b: Record<string, unknown>;
      try { b = await readBody(req); } catch (x) { return reject(x instanceof Error ? x.message : "invalid_body", 400); }
      if (typeof b.permit !== "string") return reject("permit_required", 401);
      const c = await verify(this.env.PERMIT_SIGNING_SECRET, b.permit);
      if (!c || c.destination !== "sandbox:ledger" || !ACTIONS.has(c.action)) return reject("permit_invalid", 403);
      const ledger = this.ctx.exports.SandboxLedger.getByName("sqra-destination-ledger-v1");
      return ledger.fetch(new Request("https://ledger.internal/apply", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ permit: b.permit }) }));
    }
    return reject("not_found", 404);
  }
}

export class SandboxVerifier extends DurableObject<Env> {
  constructor(ctx: DurableObjectState, env: Env) { super(ctx, env); }
  async fetch(req: Request): Promise<Response> {
    if (req.method !== "POST" || new URL(req.url).pathname !== "/verify") return reject("not_found", 404);
    let b: Record<string, unknown>;
    try { b = await readBody(req); } catch (x) { return reject(x instanceof Error ? x.message : "invalid_body", 400); }
    const { request_id, action, destination, payload_hash } = b;
    if (typeof request_id !== "string" || typeof action !== "string" || typeof destination !== "string" || typeof payload_hash !== "string") return reject("verification_input_invalid", 400);
    const ledger = this.ctx.exports.SandboxLedger.getByName("sqra-destination-ledger-v1");
    const res = await ledger.fetch(new Request("https://ledger.internal/receipts/" + request_id));
    if (res.status === 404) return respond({ verified: false, definitive_absence: false, verifier_id: VERIFIER_ID });
    if (!res.ok) return reject("destination_read_failed", 503);
    const receipt = (await res.json() as { receipt: Receipt }).receipt;
    const ok = receipt.request_id === request_id && receipt.action === action &&
      receipt.destination === destination && receipt.payload_hash === payload_hash;
    return respond({
      verified: ok, definitive_absence: false, verifier_id: VERIFIER_ID,
      evidence: ok ? {
        provider_receipt_id: receipt.receipt_id, effect_digest: receipt.effect_digest,
        destination: receipt.destination, payload_hash: receipt.payload_hash, observed_at: Date.now()
      } : null
    });
  }
}


export class RootReplayLedger extends DurableObject<Env> {
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    ctx.storage.sql.exec("CREATE TABLE IF NOT EXISTS root_claims (decision_id TEXT PRIMARY KEY, nonce TEXT UNIQUE NOT NULL, expires_at INTEGER NOT NULL)");
  }
  async fetch(req: Request): Promise<Response> {
    if (req.method !== "POST" || new URL(req.url).pathname !== "/claim") return reject("not_found", 404);
    let b: Record<string, unknown>;
    try { b = await readBody(req); } catch (x) { return reject(x instanceof Error ? x.message : "invalid_body", 400); }
    if (typeof b.decision_id !== "string" || !/^[0-9a-f-]{36}$/i.test(b.decision_id) ||
        typeof b.nonce !== "string" || !/^[0-9a-f-]{36}$/i.test(b.nonce) ||
        typeof b.expires_at !== "number" || !Number.isSafeInteger(b.expires_at) ||
        b.expires_at <= Date.now() || b.expires_at > Date.now() + 120_000) return reject("root_claim_invalid", 400);
    return this.ctx.blockConcurrencyWhile(async () => {
      try {
        // Expired claims no longer protect a live decision; prune them before
        // checking uniqueness so the replay ledger does not grow forever.
        this.ctx.storage.sql.exec("DELETE FROM root_claims WHERE expires_at <= ?", Date.now());
        const existing = list(this.ctx.storage.sql.exec<{ decision_id: string; nonce: string }>(
          "SELECT decision_id,nonce FROM root_claims WHERE decision_id=? OR nonce=? LIMIT 1",
          b.decision_id as string, b.nonce as string
        ))[0];
        if (existing) return reject("root_decision_replay", 409);
        this.ctx.storage.transactionSync(() => this.ctx.storage.sql.exec(
          "INSERT INTO root_claims(decision_id,nonce,expires_at) VALUES(?,?,?)",
          b.decision_id as string, b.nonce as string, b.expires_at as number
        ));
        return respond({ claimed: true }, 201);
      } catch {
        return reject("root_replay_ledger_unavailable", 503);
      }
    });
  }
}

export class PolicyCoordinator extends DurableObject<Env> {
  constructor(ctx: DurableObjectState, env: Env) {
    super(ctx, env);
    ctx.storage.sql.exec("CREATE TABLE IF NOT EXISTS requests (request_id TEXT PRIMARY KEY,client_request_id TEXT NOT NULL,agent_id TEXT NOT NULL,action TEXT NOT NULL,destination TEXT NOT NULL,payload_hash TEXT NOT NULL,policy_version TEXT NOT NULL,policy_hash TEXT NOT NULL DEFAULT '',data_classification TEXT NOT NULL DEFAULT 'internal',risk_tier TEXT NOT NULL DEFAULT 'medium',state TEXT NOT NULL,created_at INTEGER NOT NULL,expires_at INTEGER NOT NULL,approved_by TEXT,approved_at INTEGER,consumed_at INTEGER,receipt_id TEXT,verifier_id TEXT,failure_code TEXT,UNIQUE(agent_id,client_request_id))");
    const columns = new Set(list(ctx.storage.sql.exec<{ name: string }>("PRAGMA table_info(requests)")).map(column => column.name));
    const migrations: Array<[string, string]> = [
      ["policy_hash", "ALTER TABLE requests ADD COLUMN policy_hash TEXT NOT NULL DEFAULT ''"],
      ["data_classification", "ALTER TABLE requests ADD COLUMN data_classification TEXT NOT NULL DEFAULT 'internal'"],
      ["risk_tier", "ALTER TABLE requests ADD COLUMN risk_tier TEXT NOT NULL DEFAULT 'medium'"]
    ];
    for (const [name, sql] of migrations) if (!columns.has(name)) ctx.storage.sql.exec(sql);
    ctx.storage.sql.exec("CREATE INDEX IF NOT EXISTS request_state_idx ON requests(state,created_at DESC)");
  }
  async fetch(req: Request): Promise<Response> {
    const u = new URL(req.url);
    if (req.method === "POST" && u.pathname === "/requests") return this.create(req);
    if (req.method === "GET" && u.pathname === "/requests") return this.list();
    const m = u.pathname.match(/^\/requests\/([0-9a-f-]{36})\/(approve|dispatch|reconcile)$/i);
    if (req.method === "POST" && m) {
      if (m[2] === "approve") return this.approve(m[1]!, req.headers.get("x-sqra-operator-id") || "");
      if (m[2] === "dispatch") return this.dispatch(m[1]!, req);
      if (m[2] === "reconcile") return this.reconcile(m[1]!, req.headers.get("x-sqra-operator-id") || "");
    }
    return reject("not_found", 404);
  }
  private async create(req: Request): Promise<Response> {
    let b: Record<string, unknown>;
    try { b = await readBody(req); } catch (x) { return reject(x instanceof Error ? x.message : "invalid_body", 400); }
    const { agent_id, client_request_id, action, destination, payload } = b;
    if (typeof agent_id !== "string" || typeof client_request_id !== "string" || client_request_id.length < 8 ||
      client_request_id.length > 128 || typeof action !== "string" || !ACTIONS.has(action) ||
      typeof destination !== "string" || destination.length > 256 || !("payload" in b)) return reject("request_invalid", 400);
    let hash: string;
    try { hash = await sha(canonical(payload as Json)); } catch (x) { return reject(x instanceof Error ? x.message : "payload_invalid", 400); }
    let p: Policy;
    try { p = getPolicy(this.env); } catch { return reject("policy_configuration_invalid", 503); }
    const principal = p.agents[agent_id];
    const classification = p.destination_classification[destination];
    const riskTier = classification === "restricted" ? "critical" : ["delete", "transfer", "send"].includes(action) || classification === "confidential" ? "high" : classification === "internal" || action === "write" ? "moderate" : "low";
    if (!principal || !principal.actions.includes(action) || !principal.destinations.includes(destination) || !classification || !principal.classifications.includes(classification)) {
      const reason = !principal ? "agent_not_registered" : !principal.actions.includes(action) ? "action_not_allowed" : !principal.destinations.includes(destination) ? "destination_not_allowed" : !classification ? "destination_classification_missing" : "data_classification_not_allowed";
      const id = crypto.randomUUID();
      try { await writeEvidence(this.ctx, makeEvent("deny:" + id, "policy_denied", agent_id, id, { action, destination, reason, payload_hash: hash, policy_version: p.version })); }
      catch { return reject("evidence_vault_unavailable", 503); }
      return reject("policy_denied", 403, { reason });
    }
    return this.ctx.blockConcurrencyWhile(async () => {
      const old = list(this.ctx.storage.sql.exec<RequestRow>("SELECT * FROM requests WHERE agent_id=? AND client_request_id=?", agent_id, client_request_id))[0];
      if (old) return old.payload_hash === hash && old.action === action && old.destination === destination
        ? respond({ ...publicRequest(old), replay: true }) : reject("client_request_id_conflict", 409);
      const now = Date.now(), id = crypto.randomUUID(), expires = now + p.request_ttl_seconds * 1000;
      const policyHash = await sha(canonical(p as unknown as Json));
      const auto = p.auto_approve_actions.includes(action) && p.auto_approve_classifications.includes(classification) && !p.operator_approval_actions.includes(action);
      const state = auto ? "APPROVED" : "APPROVAL_PENDING";
      try { await writeEvidence(this.ctx, makeEvent("create:" + id, "request_created", agent_id, id, { action, destination, payload_hash: hash, policy_version: p.version, policy_hash: policyHash, data_classification: classification, risk_tier: riskTier, state, expires_at: expires })); }
      catch { return reject("evidence_vault_unavailable", 503); }
      this.ctx.storage.sql.exec("INSERT INTO requests(request_id,client_request_id,agent_id,action,destination,payload_hash,policy_version,policy_hash,data_classification,risk_tier,state,created_at,expires_at,approved_by,approved_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
        id, client_request_id, agent_id, action, destination, hash, p.version, policyHash, classification, riskTier, state, now, expires, auto ? "policy:auto" : null, auto ? now : null);
      return respond(publicRequest(list(this.ctx.storage.sql.exec<RequestRow>("SELECT * FROM requests WHERE request_id=?", id))[0]!), 201);
    });
  }
  private async approve(id: string, operatorId: string): Promise<Response> {
    if (!/^[a-zA-Z0-9._:@-]{3,128}$/.test(operatorId)) return reject("operator_identity_required", 401);
    return this.ctx.blockConcurrencyWhile(async () => {
      const r = list(this.ctx.storage.sql.exec<RequestRow>("SELECT * FROM requests WHERE request_id=?", id))[0];
      if (!r) return reject("request_not_found", 404);
      if (r.state !== "APPROVAL_PENDING") return reject("approval_not_available", 409, { state: r.state });
      if (r.expires_at <= Date.now()) {
        try { await writeEvidence(this.ctx, makeEvent("expire:" + id, "approval_expired", "system:gate", id)); }
        catch { return reject("evidence_vault_unavailable", 503); }
        this.ctx.storage.sql.exec("UPDATE requests SET state='REJECTED',failure_code='request_expired' WHERE request_id=?", id);
        return reject("request_expired", 410);
      }
      const now = Date.now();
      try { await writeEvidence(this.ctx, makeEvent("approve:" + id, "request_approved", "operator:" + operatorId, id, {
        agent_id: r.agent_id, action: r.action, destination: r.destination, payload_hash: r.payload_hash,
        policy_version: r.policy_version, policy_hash: r.policy_hash,
        data_classification: r.data_classification, risk_tier: r.risk_tier,
        approved_at: now, expires_at: r.expires_at
      })); } catch { return reject("evidence_vault_unavailable", 503); }
      this.ctx.storage.sql.exec("UPDATE requests SET state='APPROVED',approved_by=?,approved_at=? WHERE request_id=? AND state='APPROVAL_PENDING'", "operator:" + operatorId, now, id);
      return respond(publicRequest(list(this.ctx.storage.sql.exec<RequestRow>("SELECT * FROM requests WHERE request_id=?", id))[0]!));
    });
  }
  private async dispatch(id: string, req: Request): Promise<Response> {
    let b: Record<string, unknown>;
    try { b = await readBody(req); } catch (x) { return reject(x instanceof Error ? x.message : "invalid_body", 400); }
    if (typeof b.agent_id !== "string" || !("payload" in b)) return reject("dispatch_input_invalid", 400);
    let hash: string;
    try { hash = await sha(canonical(b.payload as Json)); } catch (x) { return reject(x instanceof Error ? x.message : "payload_invalid", 400); }
    let p: Policy;
    try { p = getPolicy(this.env); } catch { return reject("policy_configuration_invalid", 503); }
    return this.ctx.blockConcurrencyWhile(async () => {
      const r = list(this.ctx.storage.sql.exec<RequestRow>("SELECT * FROM requests WHERE request_id=?", id))[0];
      if (!r) return reject("request_not_found", 404);
      if (r.agent_id !== b.agent_id) return reject("agent_binding_mismatch", 403);
      if (r.state !== "APPROVED") return reject("dispatch_not_available", 409, { state: r.state, retryable: false });
      const principal = p.agents[r.agent_id];
      const currentPolicyHash = await sha(canonical(p as unknown as Json));
      if (p.version !== r.policy_version || currentPolicyHash !== r.policy_hash || !principal || !principal.actions.includes(r.action) || !principal.destinations.includes(r.destination) || !principal.classifications.includes(r.data_classification)) {
        try { await writeEvidence(this.ctx, makeEvent("policy-drift:" + id, "dispatch_rejected_policy_drift", "system:gate", id, { approved_policy_version: r.policy_version, current_policy_version: p.version })); }
        catch { return reject("evidence_vault_unavailable", 503); }
        this.ctx.storage.sql.exec("UPDATE requests SET state='REJECTED',failure_code='policy_version_or_scope_changed' WHERE request_id=?", id);
        return reject("policy_version_or_scope_changed", 409, { state: "REJECTED" });
      }
      if (r.expires_at <= Date.now()) {
        try { await writeEvidence(this.ctx, makeEvent("expired-dispatch:" + id, "dispatch_rejected_expired", "system:gate", id)); }
        catch { return reject("evidence_vault_unavailable", 503); }
        this.ctx.storage.sql.exec("UPDATE requests SET state='REJECTED',failure_code='approval_expired' WHERE request_id=?", id);
        return reject("approval_expired", 410);
      }
      if (hash !== r.payload_hash) {
        try { await writeEvidence(this.ctx, makeEvent("tamper:" + id, "payload_fingerprint_mismatch", r.agent_id, id, { approved_hash: r.payload_hash, received_hash: hash })); }
        catch { return reject("evidence_vault_unavailable", 503); }
        this.ctx.storage.sql.exec("UPDATE requests SET state='REJECTED',failure_code='payload_fingerprint_mismatch' WHERE request_id=?", id);
        return reject("payload_fingerprint_mismatch", 409, { state: "REJECTED" });
      }
      const now = Date.now();
      const claims: Claims = {
        iss: "mfr-sqra-policy-gate", aud: "mfr-sqra-sandbox", request_id: id, agent_id: r.agent_id,
        action: r.action, destination: r.destination, payload_hash: r.payload_hash,
        policy_version: r.policy_version, nonce: crypto.randomUUID(), issued_at: now,
        expires_at: now + p.permit_ttl_seconds * 1000
      };
      const permit = await sign(this.env.PERMIT_SIGNING_SECRET, claims);
      try { await writeEvidence(this.ctx, makeEvent("dispatch:" + id, "dispatch_authorized", "system:gate", id, {
        action: r.action, destination: r.destination, payload_hash: r.payload_hash,
        permit_expires_at: claims.expires_at, nonce_hash: await sha(claims.nonce)
      })); } catch { return reject("evidence_vault_unavailable", 503); }
      this.ctx.storage.sql.exec("UPDATE requests SET state='EXECUTING',consumed_at=? WHERE request_id=? AND state='APPROVED'", now, id);
      try {
        if (r.destination !== "sandbox:ledger") throw new Error("executor_not_registered");
        const executor = this.ctx.exports.SandboxExecutor.getByName("sqra-sandbox-ledger");
        const sent = await executor.fetch(new Request("https://executor.internal/execute", {
          method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ permit })
        }));
        if (!sent.ok) throw new Error("sandbox_executor_" + sent.status);
        const receipt = (await sent.json() as { receipt: Receipt }).receipt;
        const verifier = this.ctx.exports.SandboxVerifier.getByName("sqra-independent-verifier");
        const checked = await verifier.fetch(new Request("https://verifier.internal/verify", {
          method: "POST", headers: { "content-type": "application/json" },
          body: JSON.stringify({ request_id: id, action: r.action, destination: r.destination, payload_hash: r.payload_hash })
        }));
        if (!checked.ok) throw new Error("verifier_" + checked.status);
        const v = await checked.json() as { verified: boolean; verifier_id: string; evidence: Record<string, unknown> | null };
        if (!v.verified || !v.evidence) { await this.unknown(id, "independent_verification_failed"); return respond({ request_id: id, state: "UNKNOWN", retryable: false }, 202); }
        try {
          await writeEvidence(this.ctx, makeEvent("receipt:" + id, "sandbox_receipt_observed", "sandbox:executor", id, { receipt_id: receipt.receipt_id, effect_digest: receipt.effect_digest }));
          await writeEvidence(this.ctx, makeEvent("verified:" + id, "independent_verification_passed", v.verifier_id, id, v.evidence));
        } catch { await this.unknown(id, "evidence_unavailable_after_execution"); return respond({ request_id: id, state: "UNKNOWN", retryable: false }, 202); }
        this.ctx.storage.sql.exec("UPDATE requests SET state='CONFIRMED',receipt_id=?,verifier_id=?,failure_code=NULL WHERE request_id=? AND state='EXECUTING'", receipt.receipt_id, v.verifier_id, id);
        const confirmed = list(this.ctx.storage.sql.exec<RequestRow>("SELECT * FROM requests WHERE request_id=?", id))[0]!;
        return respond({ ...publicRequest(confirmed), verified: true, sandbox_only: true });
      } catch (x) { await this.unknown(id, x instanceof Error ? x.message.slice(0, 100) : "execution_outcome_unknown"); return respond({ request_id: id, state: "UNKNOWN", retryable: false, reason: "execution_outcome_unknown" }, 202); }
    });
  }
  private async unknown(id: string, reason: string): Promise<void> {
    try { await writeEvidence(this.ctx, makeEvent("unknown:" + id, "execution_outcome_unknown", "system:gate", id, { reason })); } catch { /* fail closed: never retry */ }
    this.ctx.storage.sql.exec("UPDATE requests SET state='UNKNOWN',failure_code=? WHERE request_id=? AND state='EXECUTING'", reason, id);
  }
  private async reconcile(id: string, operatorId: string): Promise<Response> {
    if (!/^[a-zA-Z0-9._:@-]{3,128}$/.test(operatorId)) return reject("operator_identity_required", 401);
    return this.ctx.blockConcurrencyWhile(async () => {
      const r = list(this.ctx.storage.sql.exec<RequestRow>("SELECT * FROM requests WHERE request_id=?", id))[0];
      if (!r) return reject("request_not_found", 404);
      if (r.state !== "UNKNOWN") return reject("reconciliation_not_available", 409, { state: r.state });
      const verifier = this.ctx.exports.SandboxVerifier.getByName("sqra-independent-verifier");
      const response = await verifier.fetch(new Request("https://verifier.internal/verify", {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ request_id: id, action: r.action, destination: r.destination, payload_hash: r.payload_hash })
      }));
      if (!response.ok) return reject("reconciliation_unavailable", 503);
      const v = await response.json() as { verified: boolean; verifier_id: string; evidence: Record<string, unknown> | null };
      if (!v.verified || !v.evidence) return respond({ request_id: id, state: "UNKNOWN", reconciled: false, retryable: false });
      try { await writeEvidence(this.ctx, makeEvent("reconcile:" + id, "unknown_reconciled_confirmed", "operator:" + operatorId, id, { ...v.evidence, verifier_id: v.verifier_id })); }
      catch { return reject("evidence_vault_unavailable", 503); }
      this.ctx.storage.sql.exec("UPDATE requests SET state='CONFIRMED',receipt_id=?,verifier_id=?,failure_code=NULL WHERE request_id=? AND state='UNKNOWN'", String(v.evidence.provider_receipt_id), v.verifier_id, id);
      return respond({ ...publicRequest(list(this.ctx.storage.sql.exec<RequestRow>("SELECT * FROM requests WHERE request_id=?", id))[0]!), verified: true, reconciled: true, retryable: false });
    });
  }
  private list(): Response {
    const rs = list(this.ctx.storage.sql.exec<RequestRow>("SELECT * FROM requests ORDER BY created_at DESC LIMIT 100"));
    return respond({ requests: rs.map(publicRequest), total: rs.length });
  }
}

const PAGE = "<!doctype html><html lang='ar' dir='rtl'><meta charset='utf-8'><meta name='viewport' content='width=device-width,initial-scale=1'><title>MFR-SQRA Policy Gate</title><style>body{font:15px system-ui;background:#0c1424;color:#e9efff;max-width:900px;margin:24px auto;padding:12px}section{background:#15233b;border:1px solid #31415f;border-radius:14px;padding:16px;margin:12px 0}input,select,textarea{display:block;width:100%;box-sizing:border-box;margin:8px 0;padding:10px;background:#0b1528;color:white;border:1px solid #435574;border-radius:8px}button{padding:10px 14px;margin:4px;border:0;border-radius:8px;background:#89b4ff;color:#071329;font-weight:bold}pre{white-space:pre-wrap;overflow-wrap:anywhere;background:#09111f;padding:12px;border-radius:8px}</style><h1>MFR-SQRA · Policy Gate v0.5</h1><p>سلطة تحقق حتمية مستقلة — DENY BY DEFAULT — sandbox only.</p><section><h3>رموز الجلسة</h3><input id='a' type='password' placeholder='Agent bearer token'><input id='o' type='password' placeholder='Operator bearer token'><button id='health'>فحص الخدمة</button><output id='h'></output></section><section><h3>إنشاء طلب</h3><select id='action'><option>read</option><option>write</option><option>send</option><option>delete</option><option>transfer</option></select><textarea id='payload'>{\"record\":\"demo-001\",\"value\":\"safe-test\"}</textarea><button id='create'>تقييم السياسة</button><pre id='created'></pre></section><section><h3>الموافقة والتنفيذ التجريبي</h3><input id='id' placeholder='Request ID'><button id='approve'>موافقة المشغّل</button><button id='dispatch'>تنفيذ sandbox</button><button id='reconcile'>تسوية UNKNOWN</button><pre id='result'></pre></section><section><h3>طلبات وسجل الأدلة</h3><button id='requests'>الطلبات</button><button id='evidence'>فحص الأدلة</button><pre id='out'></pre></section><script>const $=x=>document.getElementById(x),headers=role=>({authorization:'Bearer '+$(role==='o'?'o':'a').value.trim(),'content-type':'application/json'});async function call(path,role,method='GET',body){const r=await fetch(path,{method,headers:headers(role),body:body===undefined?undefined:JSON.stringify(body)}),d=await r.json();if(!r.ok)throw Error(d.error||r.status);return d}$('health').onclick=async()=>{$('h').textContent=JSON.stringify(await(await fetch('/health')).json())};$('create').onclick=async()=>{try{const d=await call('/v1/requests','a','POST',{client_request_id:crypto.randomUUID(),action:$('action').value,destination:'sandbox:ledger',payload:JSON.parse($('payload').value)});$('id').value=d.request_id;$('created').textContent=JSON.stringify(d,null,2)}catch(e){$('created').textContent=e.message}};$('approve').onclick=async()=>{try{$('result').textContent=JSON.stringify(await call('/v1/requests/'+encodeURIComponent($('id').value)+'/approve','o','POST',{}),null,2)}catch(e){$('result').textContent=e.message}};$('dispatch').onclick=async()=>{try{$('result').textContent=JSON.stringify(await call('/v1/requests/'+encodeURIComponent($('id').value)+'/dispatch','a','POST',{payload:JSON.parse($('payload').value)}),null,2)}catch(e){$('result').textContent=e.message}};$('reconcile').onclick=async()=>{try{$('result').textContent=JSON.stringify(await call('/v1/requests/'+encodeURIComponent($('id').value)+'/reconcile','o','POST',{}),null,2)}catch(e){$('result').textContent=e.message}};$('requests').onclick=async()=>{try{$('out').textContent=JSON.stringify(await call('/v1/requests','o'),null,2)}catch(e){$('out').textContent=e.message}};$('evidence').onclick=async()=>{try{$('out').textContent=JSON.stringify(await call('/v1/evidence','o'),null,2)}catch(e){$('out').textContent=e.message}}</script></html>";

export default {
  async fetch(req: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const u = new URL(req.url);
    if (req.method === "GET" && u.pathname === "/") return new Response(PAGE, { headers: {
      "content-type": "text/html; charset=utf-8", "cache-control": "no-store",
      "content-security-policy": "default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
      "x-frame-options": "DENY", "referrer-policy": "no-referrer"
    } });
    if (req.method === "GET" && u.pathname === "/health") {
      let version: string | null = null; try { version = getPolicy(env).version; } catch { /* locked */ }
      const ready = !!(version && env.AGENT_TOKEN_HASHES && env.OPERATOR_TOKEN_HASHES && env.PERMIT_SIGNING_SECRET);
      return respond({ service: "MFR-SQRA Policy Gate", version: "0.5.0", status: ready ? "ok" : "locked", mode: "sandbox-only", policy_version: version, production_adapters: false });
    }


    if (env.SQRA_TEST_MODE === "true" && req.method === "POST" && u.pathname === "/_test/root-replay/claim") {
      const ledger = ctx.exports.RootReplayLedger.getByName("sqra-test-root-replay-ledger");
      let body: Record<string, unknown>;
      try { body = await readBody(req); } catch (x) { return reject(x instanceof Error ? x.message : "invalid_body", 400); }
      return ledger.fetch(new Request("https://root-ledger.internal/claim", {
        method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body)
      }));
    }
    if (req.method === "POST" && u.pathname === "/v1/root/dispatch") {
      let b: Record<string, unknown>;
      try { b = await readBody(req); } catch (x) { return reject(x instanceof Error ? x.message : "invalid_body", 400); }
      const signed = b.signed as SignedRootDecision | undefined;
      if (!signed?.decision || !isRootReservedAction(signed.decision.action) || !("payload" in b)) return reject("root_decision_invalid", 400);
      let policy: Policy, payloadHash: string, policyDigest: string;
      try { policy = getPolicy(env); payloadHash = await sha(canonical(b.payload as Json)); policyDigest = await sha(canonical(policy as unknown as Json)); }
      catch { return reject("root_policy_or_payload_invalid", 400); }
      const expected = {
        rootKeyId: signed.decision.root_key_id,
        target: "mfathialrahman-crypto/FathiMind",
        action: signed.decision.action,
        payloadSha256: payloadHash,
        policyVersion: policy.version,
        policyDigest
      };
      const verified = await verifyRootDecisionFromRegistry(signed, env.ROOT_TRUST_REGISTRY_JSON || "", expected);
      if (!verified) {
        // Never persist attacker-controlled invalid submissions: doing so would let
        // unauthenticated callers amplify requests into unbounded durable writes.
        // Rejected attempts are intentionally not appended to EvidenceVault.
        return reject("root_decision_invalid_or_untrusted", 403, { side_effects: false });
      }
      const ledger = ctx.exports.RootReplayLedger.getByName("sqra-root-replay-ledger-v1");
      const claim = await ledger.fetch(new Request("https://root-ledger.internal/claim", {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ decision_id: signed.decision.decision_id, nonce: signed.decision.nonce, expires_at: signed.decision.expires_at })
      }));
      if (!claim.ok) return reject(claim.status === 409 ? "root_decision_replay" : "root_replay_ledger_unavailable", claim.status);
      try { await writeEvidence(ctx, makeEvent("root-accepted:" + signed.decision.decision_id, "root_decision_verified_no_adapter", "root:verifier", "root", { action: signed.decision.action, key_id: signed.decision.root_key_id, payload_sha256: payloadHash })); }
      catch { return reject("evidence_vault_unavailable", 503); }
      return reject("reserved_action_not_implemented", 501, { decision_verified: true, side_effects: false, action: signed.decision.action });
    }
    const coordinator = ctx.exports.PolicyCoordinator.getByName("sqra-policy-authority-v1");
    if (req.method === "POST" && u.pathname === "/v1/requests") {
      const id = await authenticateAgent(req, env); if (!id) return reject("agent_authentication_required", 401);
      let b: Record<string, unknown>; try { b = await readBody(req); } catch (x) { return reject(x instanceof Error ? x.message : "invalid_body", 400); }
      return coordinator.fetch(new Request("https://policy.internal/requests", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...b, agent_id: id }) }));
    }
    const m = u.pathname.match(/^\/v1\/requests\/([0-9a-f-]{36})\/(approve|dispatch|reconcile)$/i);
    if (req.method === "POST" && m) {
      if (m[2] === "approve" || m[2] === "reconcile") {
        const operatorId = await authenticateOperator(req, env); if (!operatorId) return reject("operator_authentication_required", 401);
        return coordinator.fetch(new Request("https://policy.internal/requests/" + m[1] + "/" + m[2], { method: "POST", headers: { "x-sqra-operator-id": operatorId } }));
      }
      const agentId = await authenticateAgent(req, env); if (!agentId) return reject("agent_authentication_required", 401);
      let b: Record<string, unknown>; try { b = await readBody(req); } catch (x) { return reject(x instanceof Error ? x.message : "invalid_body", 400); }
      return coordinator.fetch(new Request("https://policy.internal/requests/" + m[1] + "/dispatch", {
        method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ ...b, agent_id: agentId })
      }));
    }
    if (req.method === "GET" && u.pathname === "/v1/requests") {
      if (!await authenticateOperator(req, env)) return reject("operator_authentication_required", 401);
      return coordinator.fetch(new Request("https://policy.internal/requests"));
    }
    if (req.method === "GET" && u.pathname === "/v1/evidence") {
      if (!await authenticateOperator(req, env)) return reject("operator_authentication_required", 401);
      return ctx.exports.EvidenceVault.getByName("sqra-evidence-v1").fetch(new Request("https://vault.internal/events"));
    }
    return reject("not_found", 404);
  }
} satisfies ExportedHandler<Env>;
