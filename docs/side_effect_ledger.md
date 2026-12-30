# Side-Effect Ledger — Design Notes

This document accompanies RFC-0003 and `schemas/side_effect.schema.json`.

## Why this exists

Local success is not proof of external effect. The ledger forces every potentially mutating action through a verifiable path and makes uncertainty explicit.

## Minimal usage pattern (pseudo)

```text
1. Create entry: state=PROPOSED, generate effect_id + idempotency_key, compute payload_hash.
2. Request approval → APPROVAL_PENDING.
3. On approval: re-validate all bound fields, set APPROVED + issued_at/expires_at.
4. Immediately before dispatch: re-check hash, target, actor, scope, expiry. Mismatch → REJECTED.
5. Dispatch → EXECUTING.
6. On response:
   - Independent verifier confirms destination state → CONFIRMED + provider_acknowledgement.
   - Timeout / lost response / ambiguous → UNKNOWN (do not retry automatically).
   - Clear rejection → FAILED or REJECTED.
7. For UNKNOWN: reconcile by effect_id/idempotency_key against destination.
   - Found → promote to CONFIRMED.
   - Confirmed absent → FAILED.
   - Still ambiguous → pause for authorized human review.
```

## What this does not do

- It does not invent exactly-once semantics for providers that lack them.
- It does not replace existing decision/recommendation contracts; it sits beside them for execution proof.
- It does not store secrets or raw credentials.

## Example minimal record (CONFIRMED)

```json
{
  "effect_id": "550e8400-e29b-41d4-a716-446655440000",
  "idempotency_key": "send-msg-abc123",
  "state": "CONFIRMED",
  "action_type": "send_message",
  "target": "channel:ops",
  "payload_hash": "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
  "created_at": "2026-12-11T12:00:00Z",
  "updated_at": "2026-12-11T12:00:05Z",
  "approver": "human:operator",
  "issued_at": "2026-12-11T12:00:01Z",
  "provider_acknowledgement": { "message_id": "m-987" },
  "verifier_id": "verifier:independent-1",
  "audit_events": [
    { "event": "prepare", "timestamp": "2026-12-11T12:00:00Z" },
    { "event": "approval", "timestamp": "2026-12-11T12:00:01Z" },
    { "event": "dispatch", "timestamp": "2026-12-11T12:00:02Z" },
    { "event": "verification", "timestamp": "2026-12-11T12:00:05Z" }
  ]
}
```

## Reference implementation

A zero-dependency reference implementation lives at `src/side_effect_ledger.py`.
It encodes the state machine, approval binding, UNKNOWN (no auto-retry), reconciliation, and verifier-only CONFIRMED transition.
Tests in `tests/test_side_effect_ledger.py` cover the RFC-0003 acceptance cases.

Private engines should adopt or adapt this pattern for external tool calls.
