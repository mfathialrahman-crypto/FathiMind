# RFC-0003 — Externally Verified Side-Effect Ledger and UNKNOWN Recovery

**Status:** accepted (schema + contract frozen 2026-12-11)  
**Layer:** contract  
**Depends:** RFC-0001 (shared schemas)  
**Related issue:** FathiMind #13

## Summary

Introduce a durable, auditable ledger entry for any action that can produce an external side effect. The entry tracks a strict state machine and requires independent destination evidence before declaring success. Timeouts and lost responses produce `UNKNOWN`, not automatic retry.

## Motivation

Agent or workflow “success” claims are not proof that an external action occurred exactly once. A timeout after the provider accepted the request can leave the destination changed while local state is unknown. Blind retries risk duplicate sends, writes, payments, deletes, or deployments.

## Proposal

### State model

```
PROPOSED → APPROVAL_PENDING → APPROVED → EXECUTING → CONFIRMED | UNKNOWN | REJECTED | FAILED
```

- **CONFIRMED**: Independent evidence from the destination exists (provider acknowledgement, returned resource/state, read-after-write, or durable receipt). Set only by a read-only verifier, never by the executor’s claim alone.
- **UNKNOWN**: The action may have taken effect but the outcome is not proven. It is not a failure and is not automatically retryable. Must be reconciled against the destination using the stable `effect_id` / `idempotency_key` before any retry.
- **FAILED**: Known rejection or confirmed no-effect result.
- **REJECTED**: Approval denied or invalidated (expired, payload mismatch, scope mismatch, etc.).

### Approval binding

Approval is bound to an immutable set: action_type, target, normalized payload hash, evidence snapshot hash, policy version, requester, approver, authorization scope, issued-at/expiry, and idempotency key. Every field is re-checked immediately before dispatch. Any mismatch invalidates the approval.

### Independence and audit

- A read-only verifier, separate from the executor, produces confirmation evidence.
- Persist an audit event for: prepare, approval, dispatch, provider response, reconciliation, and verification.
- Preserve `effect_id` and `idempotency_key` across retries and agent handoffs.
- High-risk actions require sampled independent review to detect approval rubber-stamping.

### Observability

Expose: UNKNOWN count and age, duplicate prevention count, approval mismatch rate, verifier disagreement, retry cause, and recovery time.

## Schema

Canonical contract: `schemas/side_effect.schema.json`.

## Risks

- Providers without native idempotency: do not claim exactly-once; rely on reconciliation and explicit UNKNOWN.
- Over-strict verification could block legitimate recovery. Mitigate with explicit human-review path for unresolved UNKNOWN.
- Schema is additive-friendly for future fields but currently closed (`additionalProperties: false`) to keep the proof contract tight.

## Rollback

- Treat the schema as optional validation. Existing flows that do not emit side-effect records continue unchanged.
- No runtime dependency is introduced by this RFC alone.

## Next steps (implementation, out of this handbook change)

1. Private engines (MFR-Cognition, SovereignEvolution, auto-serve) adopt the ledger for any external tool call.
2. Add regression tests covering timeout-after-accept → UNKNOWN, duplicate idempotency key, reconciliation, stale/mismatched approval rejection, and verifier-only CONFIRMED.
3. Surface UNKNOWN metrics in public signals where safe (no secrets).
