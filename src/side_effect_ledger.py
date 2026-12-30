"""FathiMind Side-Effect Ledger — reference implementation.

Implements the state machine and proof contract from RFC-0003 / schemas/side_effect.schema.json.
Zero external dependencies. Suitable as a starting point for private engines.

States: PROPOSED → APPROVAL_PENDING → APPROVED → EXECUTING → CONFIRMED | UNKNOWN | REJECTED | FAILED
CONFIRMED may only be set by an independent verifier with destination evidence.
UNKNOWN is never auto-retried.
"""

from __future__ import annotations

import hashlib
import json
import uuid
from dataclasses import dataclass, field
from datetime import datetime, timezone
from typing import Any, Callable, Dict, List, Optional


def _utcnow() -> str:
    return datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def canonical_payload_hash(payload: Any) -> str:
    """SHA-256 of normalized JSON payload (sorted keys, no whitespace)."""
    normalized = json.dumps(payload, sort_keys=True, separators=(",", ":"), ensure_ascii=False)
    return hashlib.sha256(normalized.encode("utf-8")).hexdigest()


@dataclass
class SideEffectRecord:
    effect_id: str
    idempotency_key: str
    state: str
    action_type: str
    target: str
    payload_hash: str
    created_at: str
    updated_at: str
    evidence_snapshot_hash: Optional[str] = None
    policy_version: Optional[str] = None
    requester: Optional[str] = None
    approver: Optional[str] = None
    authorization_scope: Optional[str] = None
    issued_at: Optional[str] = None
    expires_at: Optional[str] = None
    provider_acknowledgement: Optional[Dict[str, Any]] = None
    verifier_id: Optional[str] = None
    reconciliation_notes: Optional[str] = None
    audit_events: List[Dict[str, Any]] = field(default_factory=list)
    retry_of: Optional[str] = None

    def to_dict(self) -> Dict[str, Any]:
        d = {k: v for k, v in self.__dict__.items() if v is not None}
        return d

    def add_audit(self, event: str, actor: Optional[str] = None, details: Optional[Dict[str, Any]] = None) -> None:
        entry: Dict[str, Any] = {"event": event, "timestamp": _utcnow()}
        if actor:
            entry["actor"] = actor
        if details:
            entry["details"] = details
        self.audit_events.append(entry)
        self.updated_at = entry["timestamp"]


class SideEffectLedger:
    """In-memory reference ledger. Persist by serializing records externally."""

    def __init__(self) -> None:
        self._records: Dict[str, SideEffectRecord] = {}
        self._by_idempotency: Dict[str, str] = {}

    def propose(
        self,
        action_type: str,
        target: str,
        payload: Any,
        idempotency_key: Optional[str] = None,
        requester: Optional[str] = None,
        policy_version: Optional[str] = None,
        evidence_snapshot: Optional[Any] = None,
    ) -> SideEffectRecord:
        key = idempotency_key or str(uuid.uuid4())
        if key in self._by_idempotency:
            raise ValueError(f"idempotency_key already used: {key}")

        effect_id = str(uuid.uuid4())
        now = _utcnow()
        rec = SideEffectRecord(
            effect_id=effect_id,
            idempotency_key=key,
            state="PROPOSED",
            action_type=action_type,
            target=target,
            payload_hash=canonical_payload_hash(payload),
            created_at=now,
            updated_at=now,
            requester=requester,
            policy_version=policy_version,
            evidence_snapshot_hash=canonical_payload_hash(evidence_snapshot) if evidence_snapshot is not None else None,
        )
        rec.add_audit("prepare", actor=requester)
        self._records[effect_id] = rec
        self._by_idempotency[key] = effect_id
        return rec

    def request_approval(self, effect_id: str) -> SideEffectRecord:
        rec = self._require(effect_id)
        if rec.state != "PROPOSED":
            raise ValueError(f"cannot request approval from state {rec.state}")
        rec.state = "APPROVAL_PENDING"
        rec.add_audit("approval_requested")
        return rec

    def approve(
        self,
        effect_id: str,
        approver: str,
        authorization_scope: str,
        issued_at: Optional[str] = None,
        expires_at: Optional[str] = None,
        bound_payload_hash: Optional[str] = None,
    ) -> SideEffectRecord:
        rec = self._require(effect_id)
        if rec.state != "APPROVAL_PENDING":
            raise ValueError(f"cannot approve from state {rec.state}")
        if bound_payload_hash is not None and bound_payload_hash != rec.payload_hash:
            rec.state = "REJECTED"
            rec.add_audit("approval_rejected", actor=approver, details={"reason": "payload_hash_mismatch"})
            raise ValueError("approval rejected: payload hash mismatch")

        rec.approver = approver
        rec.authorization_scope = authorization_scope
        rec.issued_at = issued_at or _utcnow()
        rec.expires_at = expires_at
        rec.state = "APPROVED"
        rec.add_audit("approval", actor=approver)
        return rec

    def dispatch(
        self,
        effect_id: str,
        expected_payload_hash: str,
        expected_target: str,
        expected_scope: str,
        now: Optional[str] = None,
    ) -> SideEffectRecord:
        rec = self._require(effect_id)
        if rec.state != "APPROVED":
            raise ValueError(f"cannot dispatch from state {rec.state}")

        current = now or _utcnow()
        if rec.expires_at and current > rec.expires_at:
            rec.state = "REJECTED"
            rec.add_audit("dispatch_rejected", details={"reason": "expired"})
            raise ValueError("approval expired")

        if (
            expected_payload_hash != rec.payload_hash
            or expected_target != rec.target
            or expected_scope != rec.authorization_scope
        ):
            rec.state = "REJECTED"
            rec.add_audit("dispatch_rejected", details={"reason": "bound_field_mismatch"})
            raise ValueError("bound fields mismatch before dispatch")

        rec.state = "EXECUTING"
        rec.add_audit("dispatch")
        return rec

    def mark_unknown(self, effect_id: str, notes: Optional[str] = None) -> SideEffectRecord:
        rec = self._require(effect_id)
        if rec.state not in ("EXECUTING", "APPROVED"):
            raise ValueError(f"cannot mark UNKNOWN from state {rec.state}")
        rec.state = "UNKNOWN"
        rec.reconciliation_notes = notes
        rec.add_audit("unknown", details={"notes": notes})
        return rec

    def confirm(
        self,
        effect_id: str,
        verifier_id: str,
        provider_acknowledgement: Dict[str, Any],
    ) -> SideEffectRecord:
        """Only an independent verifier may call this. Executor claims are insufficient."""
        rec = self._require(effect_id)
        if rec.state not in ("EXECUTING", "UNKNOWN"):
            raise ValueError(f"cannot confirm from state {rec.state}")
        if not verifier_id or not provider_acknowledgement:
            raise ValueError("CONFIRMED requires verifier_id and provider_acknowledgement")
        rec.state = "CONFIRMED"
        rec.verifier_id = verifier_id
        rec.provider_acknowledgement = provider_acknowledgement
        rec.add_audit("verification", actor=verifier_id)
        return rec

    def fail(self, effect_id: str, reason: str) -> SideEffectRecord:
        rec = self._require(effect_id)
        if rec.state in ("CONFIRMED", "REJECTED"):
            raise ValueError(f"cannot fail from terminal state {rec.state}")
        rec.state = "FAILED"
        rec.reconciliation_notes = reason
        rec.add_audit("failed", details={"reason": reason})
        return rec

    def reconcile(
        self,
        effect_id: str,
        destination_lookup: Callable[[str, str], Optional[Dict[str, Any]]],
    ) -> SideEffectRecord:
        """Reconcile UNKNOWN against destination using effect_id / idempotency_key.

        destination_lookup(effect_id, idempotency_key) -> acknowledgement dict or None if confirmed absent.
        """
        rec = self._require(effect_id)
        if rec.state != "UNKNOWN":
            raise ValueError("reconcile only valid from UNKNOWN")

        found = destination_lookup(rec.effect_id, rec.idempotency_key)
        if found:
            # Promote via confirm path (verifier identity can be the reconciler)
            return self.confirm(effect_id, verifier_id="reconciler", provider_acknowledgement=found)
        else:
            return self.fail(effect_id, "confirmed_absent_after_reconciliation")

    def get(self, effect_id: str) -> Optional[SideEffectRecord]:
        return self._records.get(effect_id)

    def get_by_idempotency(self, key: str) -> Optional[SideEffectRecord]:
        eid = self._by_idempotency.get(key)
        return self._records.get(eid) if eid else None

    def _require(self, effect_id: str) -> SideEffectRecord:
        rec = self._records.get(effect_id)
        if rec is None:
            raise KeyError(f"unknown effect_id: {effect_id}")
        return rec
