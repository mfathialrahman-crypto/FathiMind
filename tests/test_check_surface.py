"""Handbook CI must validate schemas and refuse a live or coverage claim."""

import json
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))

import check_surface as surface


def _schema(tmp: Path, name: str = "decision.schema.json") -> None:
    schema_dir = tmp / "schemas"
    schema_dir.mkdir(parents=True, exist_ok=True)
    (schema_dir / name).write_text(
        json.dumps({"type": "object", "properties": {"id": {"type": "string"}}}),
        encoding="utf-8",
    )


def test_real_schemas_are_objects_with_properties():
    errors = surface.check_schemas(ROOT)
    assert errors == []


def test_readme_has_no_forbidden_claim():
    readme = (ROOT / "README.md").read_text(encoding="utf-8")
    for phrase in surface.FORBIDDEN:
        assert phrase not in readme


def test_rejects_live_badge(tmp_path: Path):
    for name in surface.REQUIRED_DOCS:
        (tmp_path / name).write_text("Ecosystem-Live 100% coverage\n", encoding="utf-8")
    for index in range(5):
        _schema(tmp_path, f"s{index}.schema.json")
    errors = surface.check(tmp_path, 'VERSION = "2.2.27+pro"\n', "--cov-fail-under=100\ncontents: read\n")
    assert any("Ecosystem-Live" in error for error in errors)
    assert any("2.2.27+pro" in error for error in errors)


def test_cli_against_sibling_core_when_present():
    version = ROOT.parent / "MFR-Adaptive-Intelligence-Core-Pro" / "version.py"
    workflow = ROOT.parent / "MFR-Adaptive-Intelligence-Core-Pro" / ".github/workflows/run-demo.yml"
    if not (version.is_file() and workflow.is_file()):
        return
    result = subprocess.run(
        [
            sys.executable,
            str(ROOT / "scripts/check_surface.py"),
            "--root",
            str(ROOT),
            "--version-py",
            str(version),
            "--core-workflow",
            str(workflow),
        ],
        check=False,
        capture_output=True,
        text=True,
    )
    assert result.returncode == 0, result.stderr
