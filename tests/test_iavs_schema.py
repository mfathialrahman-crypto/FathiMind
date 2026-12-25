"""Regression tests for the IAVS schema and non-negotiable policy gates."""
from __future__ import annotations
import copy
import json
import unittest
from pathlib import Path
from jsonschema import Draft202012Validator
from scripts.validate_iavs_record import policy_errors

ROOT=Path(__file__).resolve().parents[1]
SCHEMA=json.loads((ROOT/"schemas/ai_verification_record.schema.json").read_text(encoding="utf-8"))
FIXTURE=json.loads((ROOT/"examples/iavs_sample_record.json").read_text(encoding="utf-8"))

class IAVSSchemaTests(unittest.TestCase):
    def test_schema_is_valid_draft_2020_12(self):
        Draft202012Validator.check_schema(SCHEMA)
    def test_synthetic_fixture_is_schema_valid(self):
        Draft202012Validator(SCHEMA).validate(FIXTURE)
    def test_synthetic_fixture_passes_policy(self):
        self.assertEqual(policy_errors(FIXTURE),[])
    def test_unknown_root_field_is_rejected(self):
        record=copy.deepcopy(FIXTURE); record["unreviewed_extra"]="must fail"
        self.assertTrue(list(Draft202012Validator(SCHEMA).iter_errors(record)))
    def test_restricted_data_cannot_be_sent_to_provider(self):
        record=copy.deepcopy(FIXTURE); record["data_classification"]="RESTRICTED"
        self.assertTrue(any("RESTRICTED" in error for error in policy_errors(record)))
    def test_confidential_external_processing_requires_owner_approval(self):
        record=copy.deepcopy(FIXTURE); record["data_classification"]="CONFIDENTIAL"; record["external_processing_approved"]=False
        self.assertTrue(any("explicit owner approval" in error for error in policy_errors(record)))
    def test_unresolved_claim_cannot_be_hidden_by_verified_overall_status(self):
        record=copy.deepcopy(FIXTURE); record["claims"][0]["status"]="UNRESOLVED"
        self.assertTrue(any("Overall VERIFIED" in error for error in policy_errors(record)))
    def test_high_impact_review_requires_human_adjudication(self):
        record=copy.deepcopy(FIXTURE); record["risk_tier"]="R4"; record["approver"]=""; record["review_status"]="IN_REVIEW"
        errors=policy_errors(record)
        self.assertTrue(any("human approver" in error for error in errors))
        self.assertTrue(any("ADJUDICATED" in error for error in errors))

if __name__=="__main__":
    unittest.main()
