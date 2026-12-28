import { SELF } from "cloudflare:test";
import { describe, expect, it, vi } from "vitest";

const AGENT = "sqra-local-test-agent-token-v1";
const OPERATOR = "sqra-local-test-operator-token-v1";
const LIMITED_AGENT = "sqra-local-public-only-agent-token-v1";
const headers = (token: string) => ({ authorization: "Bearer " + token, "content-type": "application/json" });
const newId = () => crypto.randomUUID();

async function api(path: string, options: { token?: string; method?: string; body?: unknown } = {}) {
  const response = await SELF.fetch(new Request("https://sqra.test" + path, {
    method: options.method ?? "GET",
    headers: options.token ? headers(options.token) : undefined,
    body: options.body === undefined ? undefined : JSON.stringify(options.body)
  }));
  let data: Record<string, unknown> = {};
  try { data = await response.json() as Record<string, unknown>; } catch { /* not JSON */ }
  return { response, data };
}
async function create(action = "write", payload: unknown = { record: "test", n: 1 }, destination = "sandbox:ledger") {
  return api("/v1/requests", {
    token: AGENT, method: "POST",
    body: { client_request_id: newId(), action, destination, payload }
  });
}
async function approve(id: string) {
  return api("/v1/requests/" + id + "/approve", { token: OPERATOR, method: "POST", body: {} });
}
async function dispatch(id: string, payload: unknown) {
  return api("/v1/requests/" + id + "/dispatch", { token: AGENT, method: "POST", body: { payload } });
}

describe("MFR-SQRA Policy Gate v0.4", () => {
  it("fails closed when agent authentication is absent", async () => {
    const r = await api("/v1/requests", { method: "POST", body: { client_request_id: newId(), action: "read", destination: "sandbox:ledger", payload: {} } });
    expect(r.response.status).toBe(401);
    expect(r.data.error).toBe("agent_authentication_required");
  });

  it("rejects destinations not explicitly allowlisted", async () => {
    const r = await create("write", { x: 1 }, "https://untrusted.example");
    expect(r.response.status).toBe(403);
    expect(r.data.error).toBe("policy_denied");
    expect(r.data.reason).toBe("destination_not_allowed");
  });

  it("denies a read when the agent lacks the destination data classification", async () => {
    const r = await api("/v1/requests", {
      token: LIMITED_AGENT, method: "POST",
      body: { client_request_id: newId(), action: "read", destination: "sandbox:ledger", payload: { query: "sensitive" } }
    });
    expect(r.response.status).toBe(403);
    expect(r.data.reason).toBe("data_classification_not_allowed");
  });
  it("does not let agents self-approve non-read operations", async () => {
    const created = await create("write");
    expect(created.response.status).toBe(201);
    expect(created.data.state).toBe("APPROVAL_PENDING");
    const blocked = await dispatch(String(created.data.request_id), { record: "test", n: 1 });
    expect(blocked.response.status).toBe(409);
    expect(blocked.data.state).toBe("APPROVAL_PENDING");
  });

  it("rejects approval after the request expiry window", async () => {
    const created = await create("write");
    const id = String(created.data.request_id);
    vi.useFakeTimers();
    try {
      vi.setSystemTime(Date.now() + 301_000);
      const expired = await approve(id);
      expect(expired.response.status).toBe(410);
      expect(expired.data.error).toBe("request_expired");
    } finally {
      vi.useRealTimers();
    }
  });
  it("invalidates approval when the payload changes", async () => {
    const payload = { amount: 10, note: "original" };
    const created = await create("send", payload);
    const id = String(created.data.request_id);
    const approval = await approve(id);
    expect(approval.response.status).toBe(200);
    expect(approval.data.approved_by).toBe("operator:sandbox-operator-01");
    expect(approval.data.risk_tier).toBe("high");
    const changed = await dispatch(id, { amount: 1000, note: "tampered" });
    expect(changed.response.status).toBe(409);
    expect(changed.data.error).toBe("payload_fingerprint_mismatch");
    expect(changed.data.state).toBe("REJECTED");
    expect((await dispatch(id, payload)).response.status).toBe(409);
  });

  it("auto-approves read only when the immutable policy permits it", async () => {
    const payload = { query: "status" };
    const created = await api("/v1/requests", {
      token: AGENT, method: "POST",
      body: { client_request_id: newId(), action: "read", destination: "sandbox:ledger", data_classification: "restricted", payload }
    });
    expect(created.data.state).toBe("APPROVED");
    expect(created.data.approved_by).toBe("policy:auto");
    expect(created.data.data_classification).toBe("internal");
    expect(created.data.risk_tier).toBe("moderate");
    expect(created.data.policy_hash).toMatch(/^[0-9a-f]{64}$/);
    const executed = await dispatch(String(created.data.request_id), payload);
    expect(executed.response.status).toBe(200);
    expect(executed.data.state).toBe("CONFIRMED");
    expect(executed.data.verified).toBe(true);
  });

  it("requires destination receipt and a separate read-only verifier before CONFIRMED", async () => {
    const payload = { record: "approval", value: 42 };
    const created = await create("send", payload);
    const id = String(created.data.request_id);
    expect((await approve(id)).response.status).toBe(200);
    const executed = await dispatch(id, payload);
    expect(executed.response.status).toBe(200);
    expect(executed.data.state).toBe("CONFIRMED");
    expect(executed.data.verifier_id).toBe("sqra-destination-readback-v2");
    expect(executed.data.receipt_id).toBeTruthy();
    expect(executed.data.sandbox_only).toBe(true);
  });

  it("consumes a single approval once, including concurrent replays", async () => {
    const payload = { record: "single-use", value: 1 };
    const created = await create("delete", payload);
    const id = String(created.data.request_id);
    expect((await approve(id)).response.status).toBe(200);
    const results = await Promise.all([dispatch(id, payload), dispatch(id, payload)]);
    expect(results.filter(x => x.response.status === 200)).toHaveLength(1);
    expect(results.filter(x => x.response.status === 409)).toHaveLength(1);
  });

  it("prevents reusing a client request ID for different content", async () => {
    const id = newId();
    const first = await api("/v1/requests", { token: AGENT, method: "POST", body: { client_request_id: id, action: "write", destination: "sandbox:ledger", payload: { x: 1 } } });
    const second = await api("/v1/requests", { token: AGENT, method: "POST", body: { client_request_id: id, action: "write", destination: "sandbox:ledger", payload: { x: 2 } } });
    expect(first.response.status).toBe(201);
    expect(second.response.status).toBe(409);
    expect(second.data.error).toBe("client_request_id_conflict");
  });

  it("keeps operator and evidence interfaces inaccessible to agent credentials", async () => {
    const created = await create("write");
    const id = String(created.data.request_id);
    const approval = await api("/v1/requests/" + id + "/approve", { token: AGENT, method: "POST", body: {} });
    const evidence = await api("/v1/evidence", { token: AGENT });
    expect(approval.response.status).toBe(401);
    expect(evidence.response.status).toBe(401);
  });

  it("verifies the append-only evidence hash chain", async () => {
    const evidence = await api("/v1/evidence", { token: OPERATOR });
    expect(evidence.response.status).toBe(200);
    expect(evidence.data.verified).toBe(true);
    expect(Number(evidence.data.total)).toBeGreaterThan(0);
    expect(Array.isArray(evidence.data.events)).toBe(true);
  });

  it("rejects repeated unauthenticated root dispatch without durable evidence amplification", async () => {
    const before = await api("/v1/evidence", { token: OPERATOR });
    expect(before.response.status).toBe(200);
    const baseline = Number(before.data.total);
    for (let i = 0; i < 5; i++) {
      const decision = {
        protocol: "mfr-sqra-root-v1", audience: "mfr-sqra-control-plane",
        root_key_id: "unregistered-root", decision_id: newId(), nonce: newId(),
        issued_at: Date.now(), expires_at: Date.now() + 30_000,
        action: "merge_main", target: "mfathialrahman-crypto/FathiMind",
        payload_sha256: "0".repeat(64), policy_version: "sqra-policy-0.5.0", policy_digest: "0".repeat(64), decision: "approve"
      };
      const r = await api("/v1/root/dispatch", {
        method: "POST", body: { signed: { decision, signature: "ZmFrZQ" }, payload: { merge: true } }
      });
      expect(r.response.status).toBe(403);
      expect(r.data.error).toBe("root_decision_invalid_or_untrusted");
      expect(r.data.side_effects).toBe(false);
    }
    const after = await api("/v1/evidence", { token: OPERATOR });
    expect(after.response.status).toBe(200);
    expect(Number(after.data.total)).toBe(baseline);
  });

  it("does not allow reserved root action names through the ordinary agent request path", async () => {
    const r = await create("merge_main", { merge: true });
    expect(r.response.status).toBe(400);
    expect(r.data.error).toBe("request_invalid");
  });

  it("atomically rejects concurrent replay of the same root decision and nonce", async () => {
    const decisionId = newId(), nonce = newId(), expiresAt = Date.now() + 60_000;
    const claim = () => api("/_test/root-replay/claim", {
      method: "POST", body: { decision_id: decisionId, nonce, expires_at: expiresAt }
    });
    const results = await Promise.all([claim(), claim()]);
    expect(results.map((r: { response: Response }) => r.response.status).sort()).toEqual([201, 409]);
  });

  it("rejects reuse of a root nonce under a different decision ID", async () => {
    const nonce = newId(), expiresAt = Date.now() + 60_000;
    const claim = (decisionId: string) => api("/_test/root-replay/claim", {
      method: "POST", body: { decision_id: decisionId, nonce, expires_at: expiresAt }
    });
    expect((await claim(newId())).response.status).toBe(201);
    expect((await claim(newId())).response.status).toBe(409);
  });

  it("prunes expired replay claims before accepting a new claim", async () => {
    const decisionId = newId(), nonce = newId();
    vi.useFakeTimers();
    try {
      vi.setSystemTime(Date.now());
      const first = await api("/_test/root-replay/claim", {
        method: "POST", body: { decision_id: decisionId, nonce, expires_at: Date.now() + 1_000 }
      });
      expect(first.response.status).toBe(201);
      vi.setSystemTime(Date.now() + 2_000);
      const second = await api("/_test/root-replay/claim", {
        method: "POST", body: { decision_id: decisionId, nonce, expires_at: Date.now() + 60_000 }
      });
      expect(second.response.status).toBe(201);
    } finally {
      vi.useRealTimers();
    }
  });
});
