#!/usr/bin/env python3
"""Validate a redacted IAVS record against its JSON Schema and policy gates."""
from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path
from typing import Any

from jsonschema import Draft202012Validator, FormatChecker

ACTIVE_PROVIDER_STATES = {"AVAILABLE", "REFUSED", "TIMEOUT", "ERROR"}
VERIFIABLE_EVIDENCE_GRADES = {"E2", "E3", "E4"}
AUTHORITATIVE_EVIDENCE_GRADES = {"E3", "E4"}


def _provider_was_used(provider: dict[str, Any] | None) -> bool:
    return bool(provider and provider.get("status") in ACTIVE_PROVIDER_STATES)


def _has_external_provider(record: dict[str, Any]) -> bool:
    if _provider_was_used(record.get("primary_provider")):
        return True
    return any(_provider_was_used(item.get("provider")) for item in record.get("reviewers", []))


def policy_errors(record: dict[str, Any]) -> list[str]:
    """Return policy violations that JSON Schema alone cannot express."""
    errors: list[str] = []
    classification = record.get("data_classification")
    external_provider = _has_external_provider(record)

    if classification == "RESTRICTED" and external_provider:
        errors.append("RESTRICTED data must never be sent to an external AI provider.")
    if (
        classification == "CONFIDENTIAL"
        and external_provider
        and record.get("external_processing_approved") is not True
    ):
        errors.append("CONFIDENTIAL data sent to an external provider requires explicit owner approval.")

    risk_tier = record.get("risk_tier")
    claims = record.get("claims", [])
    unresolved = [
        item.get("claim_id", "<unknown>")
        for item in claims
        if item.get("status") != "VERIFIED"
    ]
    if record.get("overall_disposition") == "VERIFIED" and unresolved:
        errors.append(
            "Overall VERIFIED is forbidden while claims are not VERIFIED: "
            + ", ".join(unresolved)
        )

    for claim in claims:
        if claim.get("status") != "VERIFIED":
            continue
        claim_id = claim.get("claim_id", "<unknown>")
        evidence = claim.get("evidence", [])
        supporting = [
            item for item in evidence
            if item.get("supports") is True
        ]
        if not supporting:
            errors.append(
                f"VERIFIED claim {claim_id} requires at least one explicitly supporting evidence item."
            )
            continue

        acceptable = [
            item for item in supporting
            if item.get("grade") in VERIFIABLE_EVIDENCE_GRADES
        ]
        if not acceptable:
            errors.append(
                f"VERIFIED claim {claim_id} requires supporting evidence graded E2, E3, or E4; model assertions alone are insufficient."
            )

        if risk_tier in {"R3", "R4"} and not any(
            item.get("grade") in AUTHORITATIVE_EVIDENCE_GRADES
            for item in supporting
        ):
            errors.append(
                f"R3/R4 VERIFIED claim {claim_id} requires supporting primary or reproduced evidence (E3/E4)."
            )

    if risk_tier in {"R3", "R4"}:
        if not record.get("approver", "").strip():
            errors.append("R3/R4 reviews require a named human approver.")
        if record.get("review_status") != "ADJUDICATED":
            errors.append("R3/R4 reviews must be ADJUDICATED before closure.")

    return errors


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("record", type=Path)
    parser.add_argument(
        "--schema",
        type=Path,
        default=Path("schemas/ai_verification_record.schema.json"),
    )
    args = parser.parse_args()

    try:
        schema = json.loads(args.schema.read_text(encoding="utf-8"))
        record = json.loads(args.record.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as exc:
        print(f"INPUT ERROR: {exc}", file=sys.stderr)
        return 2

    try:
        Draft202012Validator.check_schema(schema)
    except Exception as exc:
        print(f"SCHEMA ERROR: {exc}", file=sys.stderr)
        return 2

    validator = Draft202012Validator(schema, format_checker=FormatChecker())
    schema_errors = sorted(
        validator.iter_errors(record),
        key=lambda err: list(map(str, err.absolute_path)),
    )
    policy = policy_errors(record)

    if schema_errors or policy:
        for error in schema_errors:
            path = ".".join(map(str, error.absolute_path)) or "<root>"
            print(f"SCHEMA VIOLATION at {path}: {error.message}")
        for error in policy:
            print(f"POLICY VIOLATION: {error}")
        return 1

    print(f"VALID: {args.record} conforms to the IAVS schema and policy gates.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
