#!/usr/bin/env python3
"""Reference side-effect ledger helpers for RFC-0003.

Provides fail-closed validation and a minimal state-transition checker.
Does not perform external I/O. Intended for handbook tests and private
engines that import or copy the contract rules.
"""

from __future__ import annotations

import hashlib
import json
import re
from datetime import datetime, timezone
from typing import Any

SCHEMA_PATH = "schemas/side_effect.schema.json"

REQUIRED = (
    "effect_id",
    "idempotency_key",
    "state",
    "action_type",
    "target",
    "payload_hash",
    "created_at",
    "updated_at",
)

STATES = {
    "PROPOSED",
    "APPROVAL_PENDING",
    "APPROVED",
    "EXECUTING",
    "CONFIRMED",
    "UNKNOWN",
    "REJECTED",
    "FAILED",
}

ALLOWED_TRANSITIONS = {
    "PROPOSED": {"APPROVAL_PENDING", "REJECTED"},
    "APPROVAL_PENDING": {"APPROVED", "REJECTED"},
    "APPROVED": {"EXECUTING", "REJECTED"},
    "EXECUTING": {"CONFIRMED", "UNKNOWN", "FAILED"},
    "UNKNOWN": {"CONFIRMED", "FAILED"},  # after reconciliation only
    "CONFIRMED": set(),
    "REJECTED": set(),
    "FAILED": set(),
}

SHA256_RE = re.compile(r"^[a-fA-F0-9]{64}$")
ISO_RE = re.compile(r"^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z$")


def sha256_hex(data: bytes | str) -> str:
    if isinstance(data, str):
        data = data.encode("utf-8")
    return hashlib.sha256(data).hexdigest()


def canonical_payload_hash(payload: Any) -> str:
    """Deterministic hash of a JSON-serializable payload."""
    text = json.dumps(payload, sort_keys=True, separators=(",", ":"), ensure_ascii=False)
    return sha256_hex(text)


def validate_record(record: dict[str, Any]) -> list[str]:
    """Return a list of error strings. Empty list means valid."""
    errors: list[str] = []
    if not isinstance(record, dict):
        return ["record must be an object"]

    for key in REQUIRED:
        if key not in record or record[key] in (None, ""):
            errors.append(f"missing required field: {key}")

    state = record.get("state")
    if state not in STATES:
        errors.append(f"invalid state: {state}")

    ph = record.get("payload_hash")
    if ph is not None and not SHA256_RE.match(str(ph)):
        errors.append("payload_hash must be 64-char hex SHA-256")

    for ts_field in ("created_at", "updated_at", "issued_at", "expires_at"):
        val = record.get(ts_field)
        if val is not None and not ISO_RE.match(str(val)):
            errors.append(f"{ts_field} must be ISO-8601 UTC ending with Z")

    # CONFIRMED requires independent evidence
    if state == "CONFIRMED":
        if not record.get("provider_acknowledgement") and not record.get("verifier_id"):
            errors.append("CONFIRMED requires provider_acknowledgement or verifier_id")

    # APPROVED+ requires approver
    if state in {"APPROVED", "EXECUTING", "CONFIRMED", "UNKNOWN", "FAILED"}:
        if not record.get("approver"):
            errors.append(f"{state} requires approver")

    return errors


def can_transition(current: str, next_state: str) -> bool:
    return next_state in ALLOWED_TRANSITIONS.get(current, set())


def now_utc() -> str:
    return datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
