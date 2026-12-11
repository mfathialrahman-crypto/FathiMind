"""Reference implementation of the FathiMind externally verified side-effect ledger.

State machine:
PROPOSED → APPROVAL_PENDING → APPROVED → EXECUTING → CONFIRMED | UNKNOWN | REJECTED | FAILED

CONFIRMED only via independent verifier evidence.
UNKNOWN is not auto-retryable; requires reconciliation.
"""

from __future__ import annotations

import hashlib
import json
import uuid
from dataclasses import dataclass, field, asdict
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional, Set
from enum import Enum

class SideEffectState(str, Enum):
    PROPOSED = "PROPOSED"
    APPROVAL_PENDING = "APPROVAL_PENDING"
    APPROVED = "APPROVED"
    EXECUTING = "EXECUTING"
    CONFIRMED = "CONFIRMED"
    UNKNOWN = "UNKNOWN"
    REJECTED = "REJECTED"
    FAILED = "FAILED"

@dataclass
class SideEffectEntry:
    effect_id: str
    idempotency_key: str
    state: SideEffectState
    action_type: str
    target: Dict[str, Any]
    payload_hash: str
    created_at: str
    updated_at: str
    evidence: Optional[Dict[str, Any]] = None
    approval: Optional[Dict[str, Any]] = None
    audit_log: List[Dict[str, Any]] = field(default_factory=list)
    notes: str = ""

    def to_dict(self) -> Dict[str, Any]:
        d = asdict(self)
        d["state"] = self.state.value
        return d

class SideEffectLedger:
    """In-memory reference ledger. Replace with durable store in production engines."""

    def __init__(self) -> None:
        self._entries: Dict[str, SideEffectEntry] = {}
        self._by_idempotency: Dict[str, str] = {}

    def propose(
        self,
        action_type: str,
        target: Dict[str, Any],
        payload: Dict[str, Any],
        idempotency_key: Optional[str] = None,
    ) -> SideEffectEntry:
        effect_id = str(uuid.uuid4())
        key = idempotency_key or str(uuid.uuid4())
        if key in self._by_idempotency:
            raise ValueError(f"Idempotency key already used: {key}")

        payload_hash = hashlib.sha256(
            json.dumps(payload, sort_keys=True, separators=(",", ":")).encode()
        ).hexdigest()
        now = datetime.now(timezone.utc).isoformat()

        entry = SideEffectEntry(
            effect_id=effect_id,
            idempotency_key=key,
            state=SideEffectState.PROPOSED,
            action_type=action_type,
            target=target,
            payload_hash=payload_hash,
            created_at=now,
            updated_at=now,
        )
        entry.audit_log.append({"event": "propose", "at": now, "by": "system"})
        self._entries[effect_id] = entry
        self._by_idempotency[key] = effect_id
        return entry

    def request_approval(self, effect_id: str) -> SideEffectEntry:
        entry = self._get(effect_id)
        if entry.state != SideEffectState.PROPOSED:
            raise ValueError(f"Cannot request approval from {entry.state}")
        entry.state = SideEffectState.APPROVAL_PENDING
        self._touch(entry, "request_approval")
        return entry

    def approve(
        self,
        effect_id: str,
        approver: str,
        scope: str,
        expires_at: str,
        evidence_hash: Optional[str] = None,
    ) -> SideEffectEntry:
        entry = self._get(effect_id)
        if entry.state != SideEffectState.APPROVAL_PENDING:
            raise ValueError(f"Cannot approve from {entry.state}")
        entry.approval = {
            "approver": approver,
            "scope": scope,
            "expires_at": expires_at,
            "evidence_hash": evidence_hash,
            "bound_payload_hash": entry.payload_hash,
            "bound_action_type": entry.action_type,
            "issued_at": datetime.now(timezone.utc).isoformat(),
        }
        entry.state = SideEffectState.APPROVED
        self._touch(entry, "approve", extra={"approver": approver})
        return entry

    def reject(self, effect_id: str, reason: str) -> SideEffectEntry:
        entry = self._get(effect_id)
        if entry.state not in (SideEffectState.APPROVAL_PENDING, SideEffectState.APPROVED):
            raise ValueError(f"Cannot reject from {entry.state}")
        entry.state = SideEffectState.REJECTED
        entry.notes = reason
        self._touch(entry, "reject", extra={"reason": reason})
        return entry

    def start_execution(self, effect_id: str) -> SideEffectEntry:
        entry = self._get(effect_id)
        if entry.state != SideEffectState.APPROVED:
            raise ValueError(f"Cannot execute from {entry.state}")
        # Re-check approval binding
        if entry.approval:
            if entry.approval.get("bound_payload_hash") != entry.payload_hash:
                raise ValueError("Approval payload hash mismatch — invalidated")
            # expiry check would go here
        entry.state = SideEffectState.EXECUTING
        self._touch(entry, "start_execution")
        return entry

    def mark_unknown(self, effect_id: str, reason: str = "timeout or lost response") -> SideEffectEntry:
        entry = self._get(effect_id)
        if entry.state != SideEffectState.EXECUTING:
            raise ValueError(f"Cannot mark unknown from {entry.state}")
        entry.state = SideEffectState.UNKNOWN
        entry.notes = reason
        self._touch(entry, "mark_unknown", extra={"reason": reason})
        return entry

    def confirm_with_evidence(
        self,
        effect_id: str,
        verifier: str,
        evidence: Dict[str, Any],
    ) -> SideEffectEntry:
        """Independent verifier path only. Executor cannot call this."""
        entry = self._get(effect_id)
        if entry.state not in (SideEffectState.EXECUTING, SideEffectState.UNKNOWN):
            raise ValueError(f"Cannot confirm from {entry.state}")
        entry.evidence = {
            "verifier": verifier,
            "evidence": evidence,
            "verified_at": datetime.now(timezone.utc).isoformat(),
        }
        entry.state = SideEffectState.CONFIRMED
        self._touch(entry, "confirm", extra={"verifier": verifier})
        return entry

    def fail(self, effect_id: str, reason: str) -> SideEffectEntry:
        entry = self._get(effect_id)
        if entry.state not in (SideEffectState.EXECUTING, SideEffectState.UNKNOWN, SideEffectState.APPROVED):
            raise ValueError(f"Cannot fail from {entry.state}")
        entry.state = SideEffectState.FAILED
        entry.notes = reason
        self._touch(entry, "fail", extra={"reason": reason})
        return entry

    def reconcile(self, effect_id: str, destination_state: str, evidence: Optional[Dict[str, Any]] = None) -> SideEffectEntry:
        """Attempt to resolve UNKNOWN by checking destination."""
        entry = self._get(effect_id)
        if entry.state != SideEffectState.UNKNOWN:
            raise ValueError("Reconcile only valid for UNKNOWN")
        if destination_state == "present":
            return self.confirm_with_evidence(effect_id, "reconciler", evidence or {"source": "read-after-write"})
        elif destination_state == "absent":
            return self.fail(effect_id, "reconciled as no-effect")
        else:
            # still unknown
            self._touch(entry, "reconcile_inconclusive")
            return entry

    def get(self, effect_id: str) -> Optional[SideEffectEntry]:
        return self._entries.get(effect_id)

    def get_by_idempotency(self, key: str) -> Optional[SideEffectEntry]:
        eid = self._by_idempotency.get(key)
        return self._entries.get(eid) if eid else None

    def list_unknown(self) -> List[SideEffectEntry]:
        return [e for e in self._entries.values() if e.state == SideEffectState.UNKNOWN]

    def _get(self, effect_id: str) -> SideEffectEntry:
        e = self._entries.get(effect_id)
        if not e:
            raise KeyError(f"Unknown effect_id: {effect_id}")
        return e

    def _touch(self, entry: SideEffectEntry, event: str, extra: Optional[Dict[str, Any]] = None) -> None:
        entry.updated_at = datetime.now(timezone.utc).isoformat()
        log = {"event": event, "at": entry.updated_at}
        if extra:
            log.update(extra)
        entry.audit_log.append(log)

def validate_against_schema(entry: SideEffectEntry, schema_path: str = "schemas/side_effect.schema.json") -> bool:
    """Optional JSON Schema validation. Requires jsonschema if available."""
    try:
        import jsonschema
        with open(schema_path) as f:
            schema = json.load(f)
        jsonschema.validate(entry.to_dict(), schema)
        return True
    except ImportError:
        return False  # optional
    except Exception:
        return False
