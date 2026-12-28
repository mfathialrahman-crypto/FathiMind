"""Tests for the side-effect ledger reference implementation.

Covers RFC-0003 acceptance criteria:
- timeout-after-accept → UNKNOWN (not FAILED, no auto-retry)
- duplicate idempotency key rejected
- reconciliation promotes UNKNOWN → CONFIRMED or FAILED
- stale / mismatched approval rejected before execution
- CONFIRMED only with independent verifier evidence
"""

import pytest
from src.side_effect_ledger import SideEffectLedger, canonical_payload_hash


@pytest.fixture
def ledger() -> SideEffectLedger:
    return SideEffectLedger()


def test_propose_and_happy_path(ledger: SideEffectLedger) -> None:
    payload = {"text": "hello"}
    rec = ledger.propose("send_message", "channel:ops", payload, requester="agent:1")
    assert rec.state == "PROPOSED"
    assert rec.payload_hash == canonical_payload_hash(payload)

    ledger.request_approval(rec.effect_id)
    ledger.approve(rec.effect_id, approver="human:ops", authorization_scope="send:ops")
    assert rec.state == "APPROVED"

    ledger.dispatch(rec.effect_id, rec.payload_hash, rec.target, "send:ops")
    assert rec.state == "EXECUTING"

    ledger.confirm(rec.effect_id, "verifier:1", {"message_id": "m-1"})
    assert rec.state == "CONFIRMED"
    assert rec.verifier_id == "verifier:1"
    assert rec.provider_acknowledgement == {"message_id": "m-1"}


def test_duplicate_idempotency_key_rejected(ledger: SideEffectLedger) -> None:
    ledger.propose("send_message", "channel:ops", {"a": 1}, idempotency_key="k1")
    with pytest.raises(ValueError, match="idempotency_key already used"):
        ledger.propose("send_message", "channel:ops", {"a": 1}, idempotency_key="k1")


def test_timeout_produces_unknown_not_failed(ledger: SideEffectLedger) -> None:
    rec = ledger.propose("deploy", "prod", {"version": "1"})
    ledger.request_approval(rec.effect_id)
    ledger.approve(rec.effect_id, "human", "deploy:prod")
    ledger.dispatch(rec.effect_id, rec.payload_hash, rec.target, "deploy:prod")
    ledger.mark_unknown(rec.effect_id, notes="provider timeout after accept")
    assert rec.state == "UNKNOWN"
    # no automatic retry path exists
    assert ledger.get_by_idempotency(rec.idempotency_key) is rec


def test_reconcile_to_confirmed(ledger: SideEffectLedger) -> None:
    rec = ledger.propose("create_resource", "aws:s3", {"name": "bucket"})
    ledger.request_approval(rec.effect_id)
    ledger.approve(rec.effect_id, "human", "s3:create")
    ledger.dispatch(rec.effect_id, rec.payload_hash, rec.target, "s3:create")
    ledger.mark_unknown(rec.effect_id)

    def lookup(eid: str, key: str) -> dict:
        return {"resource_id": "arn:bucket"}

    ledger.reconcile(rec.effect_id, lookup)
    assert rec.state == "CONFIRMED"
    assert rec.provider_acknowledgement == {"resource_id": "arn:bucket"}


def test_reconcile_to_failed_when_absent(ledger: SideEffectLedger) -> None:
    rec = ledger.propose("delete", "resource:1", {})
    ledger.request_approval(rec.effect_id)
    ledger.approve(rec.effect_id, "human", "delete")
    ledger.dispatch(rec.effect_id, rec.payload_hash, rec.target, "delete")
    ledger.mark_unknown(rec.effect_id)

    ledger.reconcile(rec.effect_id, lambda e, k: None)
    assert rec.state == "FAILED"


def test_expired_approval_rejected(ledger: SideEffectLedger) -> None:
    rec = ledger.propose("send", "target", {"x": 1})
    ledger.request_approval(rec.effect_id)
    ledger.approve(
        rec.effect_id,
        "human",
        "send",
        expires_at="2020-01-01T00:00:00Z",
    )
    with pytest.raises(ValueError, match="expired"):
        ledger.dispatch(rec.effect_id, rec.payload_hash, rec.target, "send", now="2026-01-01T00:00:00Z")
    assert rec.state == "REJECTED"


def test_payload_mismatch_on_approve_rejected(ledger: SideEffectLedger) -> None:
    rec = ledger.propose("send", "target", {"x": 1})
    ledger.request_approval(rec.effect_id)
    with pytest.raises(ValueError, match="payload hash mismatch"):
        ledger.approve(rec.effect_id, "human", "send", bound_payload_hash="0" * 64)
    assert rec.state == "REJECTED"


def test_bound_field_mismatch_on_dispatch(ledger: SideEffectLedger) -> None:
    rec = ledger.propose("send", "target", {"x": 1})
    ledger.request_approval(rec.effect_id)
    ledger.approve(rec.effect_id, "human", "send")
    with pytest.raises(ValueError, match="bound fields mismatch"):
        ledger.dispatch(rec.effect_id, "wronghash", rec.target, "send")
    assert rec.state == "REJECTED"


def test_confirm_requires_verifier_evidence(ledger: SideEffectLedger) -> None:
    rec = ledger.propose("send", "target", {})
    ledger.request_approval(rec.effect_id)
    ledger.approve(rec.effect_id, "human", "send")
    ledger.dispatch(rec.effect_id, rec.payload_hash, rec.target, "send")
    with pytest.raises(ValueError, match="requires verifier_id"):
        ledger.confirm(rec.effect_id, "", {})
    assert rec.state == "EXECUTING"


def test_audit_trail_present(ledger: SideEffectLedger) -> None:
    rec = ledger.propose("send", "t", {})
    ledger.request_approval(rec.effect_id)
    ledger.approve(rec.effect_id, "h", "s")
    events = [e["event"] for e in rec.audit_events]
    assert "prepare" in events
    assert "approval" in events
