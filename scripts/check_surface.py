#!/usr/bin/env python3
"""Executable handbook checks. File existence is not the gate."""

from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path

VERSION_RE = re.compile(r'^VERSION\s*=\s*"([^"]+)"\s*$', re.M)
REQUIRED_DOCS = (
    "README.md",
    "AGENTS.md",
    "CHANGELOG.md",
    "LICENSE",
    "SECURITY.md",
    "CONTRIBUTING.md",
)
FORBIDDEN = ("Ecosystem-Live", "100% coverage", "CI green")


def extract_version(version_py: str) -> str:
    match = VERSION_RE.search(version_py)
    if not match:
        raise ValueError("version.py has no VERSION assignment")
    return match.group(1)


def check_schemas(root: Path) -> list[str]:
    errors: list[str] = []
    files = sorted((root / "schemas").glob("*.schema.json"))
    if len(files) < 5:
        errors.append(f"expected at least 5 schemas, found {len(files)}")
    for path in files:
        try:
            data = json.loads(path.read_text(encoding="utf-8"))
        except json.JSONDecodeError as exc:
            errors.append(f"{path.name}: {exc}")
            continue
        if not isinstance(data, dict) or data.get("type") != "object" or "properties" not in data:
            errors.append(f"{path.name}: schema must be an object with properties")
    return errors


def check(root: Path, version_py: str | None = None, workflow: str | None = None) -> list[str]:
    errors = check_schemas(root)
    for name in REQUIRED_DOCS:
        if not (root / name).is_file():
            errors.append(f"missing {name}")
    readme_path = root / "README.md"
    if not readme_path.is_file():
        return errors
    readme = readme_path.read_text(encoding="utf-8")
    for phrase in FORBIDDEN:
        if phrase in readme:
            errors.append(f"unsupported claim present: {phrase}")
    if version_py is not None:
        try:
            version = extract_version(version_py)
        except ValueError as exc:
            errors.append(str(exc))
        else:
            if version not in readme:
                errors.append(f"README.md missing Core Pro version {version}")
    if workflow is not None:
        if "--cov-fail-under=100" not in workflow:
            errors.append("Core Pro workflow does not enforce --cov-fail-under=100")
        if "contents: read" not in workflow:
            errors.append("Core Pro workflow missing contents: read")
    return errors


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("--root", type=Path, required=True)
    parser.add_argument("--version-py", type=Path)
    parser.add_argument("--core-workflow", type=Path)
    args = parser.parse_args(argv)
    errors = check(
        args.root,
        args.version_py.read_text(encoding="utf-8") if args.version_py else None,
        args.core_workflow.read_text(encoding="utf-8") if args.core_workflow else None,
    )
    if errors:
        for error in errors:
            print(f"ERROR: {error}", file=sys.stderr)
        return 1
    print("handbook surface aligned")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
