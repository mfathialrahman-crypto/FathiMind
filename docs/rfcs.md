# RFCs

Request for comments. Write here before changing a contract or a cross-repo flow.

## Template

```
RFC: <number> — <title>
Status: draft | accepted | implemented | rejected
Layer: helix | mfr | aether | sovereign | contract
Summary:
Motivation:
Proposal:
Risks:
Rollback:
```

## RFC-0001 — Shared event and decision schemas

- **Status:** implemented (schemas created 2026-09-26)
- **Layer:** contract
- **Summary:** Freeze Event, Decision, Recommendation, Target objects as versioned JSON schemas.
- **Motivation:** SovereignEvolution listed `shared-contracts` at high score. Without schemas, cross-project flow couples implementations.
- **Proposal:** Implemented. Files live in this repository:
  - `schemas/event.schema.json`
  - `schemas/decision.schema.json`
  - `schemas/recommendation.schema.json`
  - `schemas/target.schema.json`
- **Next step:** Runtimes continue optional validation on write. Validation remains non-blocking.
- **Risks:** Existing JSON fields vary slightly. Schemas allow additive fields (`additionalProperties: true`).
- **Rollback:** Keep writing current JSON; validation stays optional.

## RFC-0002 — Helix → MFR → Aether data flow

- **Status:** implemented
- **Depends:** RFC-0001
- **Layer:** aether
- **Summary:** AetherMind may load sibling envelopes (`helix_insights.json` / related) when present and treat them as evidence.
- **Motivation:** AetherMind should consume verified outputs from other layers instead of only re-collecting host metrics.
- **Proposal:** Optional sibling envelope ingest. Missing files → current behaviour. Confidence increases when independent layers agree.
- **Risks:** Stale files. Reject evidence older than two runtime cycles.
- **Rollback:** Ignore optional paths.

## RFC-0003 — Externally verified side-effect ledger and UNKNOWN recovery

- **Status:** accepted (schema + design notes 2026-12-11)
- **Layer:** contract
- **Summary:** Durable ledger entry for external side effects with independent verification and explicit UNKNOWN state.
- **Motivation:** Local success claims are not proof of exactly-once external effect; timeouts must not cause blind retries.
- **Proposal:** See `docs/rfc-0003-side-effect-ledger.md` and `schemas/side_effect.schema.json`. State machine includes CONFIRMED (verifier evidence required) and UNKNOWN (reconcile before any retry).
- **Risks:** Providers without idempotency; over-strict verification. Mitigated by reconciliation + human review path.
- **Rollback:** Schema is optional validation; existing flows unchanged.

## RFC-0004 — MFR-SQRA Ω Cloud Control Plane

- **Status:** draft — architecture proposal only; not deployed
- **Layer:** control-plane / security / contract
- **Summary:** Add a hosted, event-driven central coordinator above the existing engines without merging or rewriting them.
- **Motivation:** Existing engines exchange validated local envelopes and scheduled repository workflows; there is no verified hosted central control plane for cross-project correlation and durable coordination.
- **Proposal:** See [RFC-0004 Cloud Control Plane](./rfc-0004-cloud-control-plane.md). Stage read-only inventory, contract adapter, isolated staging Worker/Queue/Durable Object, then read-only production observation. Any mutation remains behind RFC-0003 approval and independent verification.
- **Risks:** Central dependency, forged/replayed events, false root-cause attribution, scope expansion, cost, data residency. Mitigations and rollback are defined in the RFC.
- **Rollback:** Disable ingress and consumers; existing local workflows and inbox/outbox paths remain unchanged.

## Completed targets (SovereignEvolution)

shared-contracts, baseline-learning, cross-project-flow, live-envelope-ingest, project-factory.

Further RFCs require a new scored target from the evolution engine.
