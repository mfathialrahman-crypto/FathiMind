# RFC-0004 — MFR-SQRA Ω Cloud Control Plane

**Status:** draft — architecture proposal only; not deployed  
**Layer:** control-plane / security / contract  
**Owner:** FathiMind HQ  
**Branch:** `mfr-sqra/rfc-0004-cloud-control-plane`

## 1. Problem statement

The current ecosystem already has specialized engines and versioned JSON contracts. FathiMind describes the pipeline as HelixMind (measure) → MFR-Cognition (verify) → AetherMind (reason) → SovereignEvolution (evolve). Existing cross-project exchange is based on validated local sibling envelopes and filesystem inbox/outbox paths. SovereignEvolution explicitly documents that its engine has no network client.

This is reliable for repository-local scheduled cycles, but it does not yet provide one hosted, independently observable control plane that can correlate signals across projects, maintain shared runtime state, route approved work, and report its own health.

This RFC proposes an additive control plane. It does not merge repositories, replace engines, or alter their current local workflows.

## 2. Goals

1. Establish one central MFR-SQRA Ω control plane above the existing engines.
2. Ingest signed/versioned project envelopes without requiring sibling engines to call one another directly.
3. Correlate events across repositories and time windows; distinguish observation, hypothesis, and verified root cause.
4. Maintain durable project/agent registry, health snapshots, event history, and execution evidence.
5. Run on hosted schedules and event triggers. “Continuous” means event-driven and scheduled execution, not an always-thinking process.
6. Keep read-only monitoring as the default; require scoped approval for every external mutation.
7. Preserve existing contracts and support rollback to current local workflows.

## 3. Non-goals

- Rewriting HelixMind, MFR-Cognition, AetherMind, SovereignEvolution, or MFR Adaptive Intelligence Core Pro.
- Moving proprietary engine source code into Cloudflare.
- Storing raw host telemetry, credentials, personal data, or secrets in central traces.
- Allowing the control plane to merge pull requests, deploy production code, rotate credentials, or delete resources autonomously.
- Claiming 24/7 monitoring until scheduled/event triggers, durable state, and heartbeat evidence are deployed and verified.

## 4. Proposed topology

```text
Existing engines and GitHub Actions
  HelixMind ── event / health envelope ──┐
  MFR-Cognition ─ decision envelope ────┤
  AetherMind ─ recommendation envelope ─┼──> HTTPS ingress Worker
  SovereignEvolution ─ target envelope ─┘           │
                                                    ▼
                                      Queue (bounded, retry-aware)
                                                    │
                                                    ▼
                                      MFR-SQRA Ω Coordinator
                                      Durable Object(s)
                                      - project/agent registry
                                      - correlation windows
                                      - state machine
                                      - append-only evidence references
                                      - heartbeat / last-seen
                                                    │
                         ┌──────────────────────────┼─────────────────────┐
                         ▼                          ▼                     ▼
                   Risk evaluator             Root-cause engine      Review queue
                         │                          │                     │
                         └──────────────> proposals only <────────────────┘
                                                    │
                                                    ▼
                                      Human approval / policy gate
                                                    │
                                                    ▼
                                      Approved scoped executor
                                      (separate capability boundary)
```

Initial deployment should use a Cloudflare Worker for authenticated ingress, a Queue for decoupled ingestion/backpressure, and a Durable Object for strongly consistent coordination and durable state. Use Workflows only when a specific multi-step operation needs durable retries or long-running orchestration. Do not add D1, KV, Vectorize, or Workers AI until a measured requirement justifies each additional service and permission.

## 5. Contract and compatibility rules

- Reuse RFC-0001 Event, Decision, Recommendation, and Target schemas as inputs.
- Keep RFC-0003 Side-Effect Ledger as the mandatory execution-proof contract for any operation with external effects.
- Add an envelope wrapper only as a backward-compatible transport layer: `schema_version`, `project_id`, `agent_id`, `source_run_id`, `occurred_at`, `received_at`, `payload_digest`, `payload`.
- Reject unknown schema versions, oversized bodies, stale timestamps outside configured limits, invalid signatures, and replayed event IDs.
- Treat duplicate delivery as expected. Use stable event IDs and idempotency keys; never assume exactly-once delivery.
- Do not silently promote a hypothesis to a verified root cause. A root cause record must reference independent evidence and the correlation window used.

## 6. Identity, authentication, and authorization

- Every producer receives a distinct identity and narrowly scoped write capability for its own project envelope type.
- The ingress validates identity, project binding, schema, size, freshness, replay status, and payload digest before enqueueing.
- No shared super-token across repositories.
- Store secrets only in the platform secret store; never in Git, JSON envelopes, logs, or Notion pages.
- The coordinator is read-only against GitHub by default.
- Any proposed GitHub write, Cloudflare deployment, external message, or resource mutation must pass RFC-0003: PROPOSED → APPROVAL_PENDING → APPROVED → EXECUTING → CONFIRMED / UNKNOWN / FAILED / REJECTED.
- UNKNOWN is not automatically retryable; reconcile against the destination before another attempt.
- Keep a separate break-glass path with explicit operator identity, expiry, reason, and audit evidence.

## 7. Risk and autonomy levels

| Level | Permitted behavior |
| --- | --- |
| L0 Observe | Collect, validate, correlate, alert; no mutations. |
| L1 Recommend | Create evidence-backed findings and proposed remediations. |
| L2 Sandbox | Run isolated tests against snapshots or disposable branches; no production side effects. |
| L3 Approved change | Execute one explicitly approved, hash-bound action; verify destination state independently. |
| L4 Autonomous low-risk | Deferred. Requires policy review, bounded allowlist, rollback test, and measured false-positive rate. |

Initial production launch is L0. L1 follows after ingestion and evidence quality are verified. L2 follows after sandbox isolation is proven. L3 is enabled per action type only after approval binding and rollback are tested. L4 is out of scope for this RFC.

## 8. Reliability and recovery

- Queue consumers must be idempotent and bounded by retry/dead-letter policy.
- Durable Object state transitions must be persisted before acknowledging a processed event.
- Maintain a heartbeat and expose last successful ingest, last successful correlation, queue age, rejected-event counts, and state-store errors.
- Define retention by data class; store hashes and minimal metadata centrally where full payload retention is unnecessary.
- Back up/export critical audit records and test restoration before production use.
- If the cloud control plane is unavailable, current GitHub Actions/local inbox-outbox cycles continue unchanged.
- A failed or stale coordinator must fail closed for mutations while continuing to preserve incoming evidence where safe.

## 9. Privacy and UAE-first controls

- Data minimization is mandatory: no raw hostnames, personal identifiers, secrets, or unnecessary telemetry fields in central events.
- Keep processing purpose, data category, retention, region, and access role documented.
- Before production data is routed, review UAE Federal Decree-Law No. 45 of 2021 on Personal Data Protection and assess any applicable free-zone regime (including DIFC or ADGM) based on the actual entity and processing context. This RFC is not a legal determination.
- Choose the Cloudflare account/location configuration only after data-flow and residency requirements are reviewed.

## 10. Phased implementation and acceptance gates

### Phase A — Read-only inventory
- Inventory existing Workers, Durable Objects, Queues, Workflows, D1, KV, routes, and account-level settings.
- Record current resource IDs and configuration fingerprints.
- No resources are created, edited, or deleted.

**Gate:** complete inventory with evidence and explicit unknowns.

### Phase B — Contract adapter
- Implement a standalone adapter that converts existing validated local envelopes into the transport wrapper.
- Add schema validation, replay protection, payload limits, and producer identity checks.
- Test against recorded fixtures from all four engines.

**Gate:** positive, negative, stale, duplicate, malformed, oversized, and unknown-version tests pass.

### Phase C — Staging control plane
- Deploy isolated staging Worker, Queue, and Durable Object.
- Ingest synthetic fixtures only.
- Verify durable state, deduplication, correlation, heartbeat, access boundaries, and failure recovery.

**Gate:** no production data, no production mutations, successful restore and rollback drill.

### Phase D — Read-only production observation
- Enable producers one at a time with scoped credentials.
- Compare central observations with existing engine outputs.
- Keep all remediation actions disabled.

**Gate:** agreed observation window with no unexplained event loss, acceptable latency, and verified audit continuity.

### Phase E — Approved remediation
- Enable only specific allowlisted action types, each with RFC-0003 approval, independent verification, and tested rollback.
- Keep merge/deploy/delete/credential rotation disabled unless separately approved.

**Gate:** action-specific security review and user approval.

## 11. Required Cloudflare authorization

The connected Cloudflare account currently records only `user:read`, `offline_access`, and `account:read`. Read attempts for Workers and Durable Objects are denied because the connection lacks an accepted Workers scope.

For the initial inventory and eventual isolated Worker/Queue/DO implementation, request the narrowest scope set supported by the consent screen:

- **Workers Editor** (`workers-scripts.edit`) — required for managing the Worker and its bindings; this is the first implementation scope to request.
- If the account's consent flow offers narrower read-only access and inventory is the only action, use **Workers Scripts Read** (`workers-scripts.read`) or **Workers Metadata Read-Only** (`workers-scripts.metadata_read`) first, then request Workers Editor only when staging deployment is approved.

Do not request Workers Admin, Account Administrator, DNS, Billing, D1, KV, Workers AI, or unrelated product scopes for Phase A. Add Queue-specific scopes only if the exact Queue endpoints require them and the design reaches that phase.

## 12. Risks and mitigations

- **Central control plane becomes a single point of failure:** local workflows remain operational; fail closed for mutations; export audit state.
- **Forged or replayed events:** producer identity, signed payloads, freshness windows, replay cache, schema validation.
- **False root-cause attribution:** require independent evidence; preserve competing hypotheses and confidence; no automatic mutation from a hypothesis.
- **Permission expansion:** stage-specific OAuth scopes; read-only first; no broad admin scope.
- **Cost growth:** bounded queue retention, sampling, payload limits, scheduled aggregation, and usage alerts.
- **Vendor lock-in:** transport wrapper and core contracts remain platform-neutral; cloud adapter stays isolated.

## 13. Rollback

Disable ingress producers and scheduled triggers; stop consumers; leave existing engine workflows unchanged. Preserve audit records and configuration fingerprints. No migration deletes or rewrites local inbox/outbox artifacts. Re-enable only after the failure cause is documented and staging verification passes.

## 14. Decision requested

Approve this RFC as the architecture direction only. Deployment, production ingestion, data migration, and any mutating automation remain separate approval gates.
