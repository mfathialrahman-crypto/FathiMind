"""Tests for the side-effect ledger reference implementation."""

import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent.parent / "src"))

from side_effect_ledger import SideEffectLedger, SideEffectState


def test_propose_and_full_happy_path():
    ledger = SideEffectLedger()
    entry = ledger.propose(
        action_type="send_message",
        target={"channel": "ops"},
        payload={"text": "hello"},
        idempotency_key="msg-001",
    )
    assert entry.state == SideEffectState.PROPOSED
    assert entry.idempotency_key == "msg-001"

    ledger.request_approval(entry.effect_id)
    assert ledger.get(entry.effect_id).state == SideEffectState.APPROVAL_PENDING

    ledger.approve(entry.effect_id, approver="human", scope="ops:write", expires_at="2099-01-01T00:00:00Z")
    assert ledger.get(entry.effect_id).state == SideEffectState.APPROVED

    ledger.start_execution(entry.effect_id)
    assert ledger.get(entry.effect_id).state == SideEffectState.EXECUTING

    ledger.confirm_with_evidence(
        entry.effect_id,
        verifier="independent",
        evidence={"provider_id": "msg_abc", "status": "delivered"},
    )
    final = ledger.get(entry.effect_id)
    assert final.state == SideEffectState.CONFIRMED
    assert final.evidence is not None
    assert len(final.audit_log) >= 5


def test_timeout_produces_unknown_not_failed():
    ledger = SideEffectLedger()
    entry = ledger.propose("deploy", {"env": "prod"}, {"version": "1.2"}, "deploy-42")
    ledger.request_approval(entry.effect_id)
    ledger.approve(entry.effect_id, "ops", "deploy", "2099-01-01")
    ledger.start_execution(entry.effect_id)
    ledger.mark_unknown(entry.effect_id, "provider timeout after accept")
    assert ledger.get(entry.effect_id).state == SideEffectState.UNKNOWN
    # not FAILED
    assert ledger.get(entry.effect_id).state != SideEffectState.FAILED


def test_duplicate_idempotency_rejected():
    ledger = SideEffectLedger()
    ledger.propose("write", {"file": "a"}, {"content": "x"}, "key-1")
    try:
        ledger.propose("write", {"file": "b"}, {"content": "y"}, "key-1")
        assert False, "should have raised"
    except ValueError as e:
        assert "already used" in str(e)


def test_reconcile_unknown_to_confirmed():
    ledger = SideEffectLedger()
    entry = ledger.propose("create", {"resource": "db"}, {}, "create-7")
    ledger.request_approval(entry.effect_id)
    ledger.approve(entry.effect_id, "admin", "create", "2099-01-01")
    ledger.start_execution(entry.effect_id)
    ledger.mark_unknown(entry.effect_id)
    ledger.reconcile(entry.effect_id, "present", {"id": "res-99"})
    assert ledger.get(entry.effect_id).state == SideEffectState.CONFIRMED


def test_reconcile_unknown_to_failed():
    ledger = SideEffectLedger()
    entry = ledger.propose("delete", {"id": "old"}, {}, "del-3")
    ledger.request_approval(entry.effect_id)
    ledger.approve(entry.effect_id, "admin", "delete", "2099-01-01")
    ledger.start_execution(entry.effect_id)
    ledger.mark_unknown(entry.effect_id)
    ledger.reconcile(entry.effect_id, "absent")
    assert ledger.get(entry.effect_id).state == SideEffectState.FAILED


def test_payload_mismatch_invalidates_approval():
    ledger = SideEffectLedger()
    entry = ledger.propose("pay", {"to": "vendor"}, {"amount": 100}, "pay-1")
    ledger.request_approval(entry.effect_id)
    ledger.approve(entry.effect_id, "finance", "pay", "2099-01-01")
    # tamper payload hash
    entry.payload_hash = "tampered"
    try:
        ledger.start_execution(entry.effect_id)
        assert False, "should reject mismatch"
    except ValueError as e:
        assert "mismatch" in str(e)


def test_list_unknown():
    ledger = SideEffectLedger()
    e1 = ledger.propose("a", {}, {}, "k1")
    ledger.request_approval(e1.effect_id)
    ledger.approve(e1.effect_id, "x", "s", "2099-01-01")
    ledger.start_execution(e1.effect_id)
    ledger.mark_unknown(e1.effect_id)
    unknowns = ledger.list_unknown()
    assert len(unknowns) == 1
    assert unknowns[0].effect_id == e1.effect_id
