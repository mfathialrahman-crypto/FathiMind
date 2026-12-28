"""Tests for the reference side-effect ledger helpers (RFC-0003)."""

import json
from pathlib import Path

import sys

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))

import side_effect_ledger as ledger


def _base(**overrides):
    rec = {
        "effect_id": "550e8400-e29b-41d4-a716-446655440000",
        "idempotency_key": "test-key-1",
        "state": "PROPOSED",
        "action_type": "send_message",
        "target": "channel:ops",
        "payload_hash": "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
        "created_at": "2026-12-28T06:00:00Z",
        "updated_at": "2026-12-28T06:00:00Z",
    }
    rec.update(overrides)
    return rec


def test_valid_proposed():
    assert ledger.validate_record(_base()) == []


def test_missing_required():
    rec = _base()
    del rec["effect_id"]
    errors = ledger.validate_record(rec)
    assert any("effect_id" in e for e in errors)


def test_invalid_state():
    errors = ledger.validate_record(_base(state="DONE"))
    assert any("invalid state" in e for e in errors)


def test_confirmed_requires_evidence():
    errors = ledger.validate_record(_base(state="CONFIRMED", approver="human:op"))
    assert any("CONFIRMED requires" in e for e in errors)


def test_confirmed_with_verifier_ok():
    rec = _base(
        state="CONFIRMED",
        approver="human:op",
        verifier_id="verifier:1",
        provider_acknowledgement={"id": "m-1"},
    )
    assert ledger.validate_record(rec) == []


def test_transition_rules():
    assert ledger.can_transition("PROPOSED", "APPROVAL_PENDING")
    assert ledger.can_transition("EXECUTING", "UNKNOWN")
    assert not ledger.can_transition("CONFIRMED", "EXECUTING")
    assert not ledger.can_transition("UNKNOWN", "EXECUTING")  # no auto-retry


def test_canonical_hash_stable():
    h1 = ledger.canonical_payload_hash({"b": 2, "a": 1})
    h2 = ledger.canonical_payload_hash({"a": 1, "b": 2})
    assert h1 == h2
    assert len(h1) == 64


def test_schema_file_exists_and_loads():
    path = ROOT / "schemas" / "side_effect.schema.json"
    data = json.loads(path.read_text(encoding="utf-8"))
    assert data["title"].startswith("FathiMind")
    assert "UNKNOWN" in data["properties"]["state"]["enum"]
