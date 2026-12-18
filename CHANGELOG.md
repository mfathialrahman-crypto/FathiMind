# Changelog

All notable changes to the FathiMind handbook and shared contracts are documented here.

The format is based on Keep a Changelog, and this project adheres to semantic versioning where applicable for the handbook.

## [Unreleased]
### Added
- RFC-0003 and `schemas/side_effect.schema.json`: externally verified side-effect ledger with UNKNOWN recovery state (addresses issue #13).
- Design notes in `docs/side_effect_ledger.md`.

### Documented
- Independent verification cycle (2026-12-18T19:23+04): Remote inspection of FathiMind HQ and public Core Pro. AGENTS.md constitution review stamp refreshed to 2026-12-18 19:23 +04 and saved to main. README Public Core Pro version references aligned to verified v2.2.26+pro (version.py). Core Pro README badge aligned. No local clones available for full test suite; remote tree, contracts, and version.py verified. No P0/P1 issues detected. Stability preserved. Continuous improvement cycle active.
- Independent verification cycle (2026-12-18T15:17+04): Remote inspection of FathiMind HQ. AGENTS.md constitution review stamp refreshed to 2026-12-18 15:17 +04 and saved to main. README Public Core Pro version aligned from 2.2.22+pro to verified 2.2.25+pro (version.py). No local clones available for full test suite; remote tree and contracts verified. No P0/P1 issues detected. Stability preserved. Continuous improvement cycle active.
- Independent verification cycle (2026-12-12T13:18+04): Full remote inspection of FathiMind HQ and local clone verification of public MFR-Adaptive-Intelligence-Core-Pro (v2.2.18+pro). pytest 39/39 passed in 0.08s, coverage 98% (5 miss), mypy --strict clean. AGENTS.md constitution review stamp refreshed to 2026-12-12 13:18 +04 and saved to main on FathiMind HQ and Core Pro. No P0/P1 issues detected. Stability preserved. Continuous improvement cycle active.
- Independent verification cycle (2026-12-11T22:17+04): Full local clone verification of public MFR-Adaptive-Intelligence-Core-Pro (v2.2.18+pro). pytest 39/39 passed in 0.20s, coverage 98%, mypy --strict clean. Versions aligned (version.py + pyproject.toml + README). AGENTS.md constitution review stamp refreshed to 2026-12-11 22:17 +04 and saved to main on FathiMind HQ and Core Pro. Issue #13 contract remains accepted (schema + RFC). No P0/P1 issues. Stability preserved. Continuous improvement active.
- Independent verification cycle (2026-12-08T10:17+04): Local clone of public MFR-Adaptive-Intelligence-Core-Pro (v2.2.15+pro). pytest 39/39 passed in 0.07s, coverage 99% (1 miss), mypy --strict clean. AGENTS.md review stamps refreshed and saved to main on FathiMind HQ and Core Pro. README ecosystem status aligned to 39 tests. No P0/P1 issues. Stability preserved. Continuous improvement active.
- Independent verification cycle (2026-12-06T12:19+04): Full local clone verification of public MFR-Adaptive-Intelligence-Core-Pro (v2.2.10+pro). pytest 36/36 passed in 0.06s, coverage 99%, mypy --strict clean. AGENTS.md constitution review stamp refreshed to 2026-12-06 12:19 +04 and saved to main on FathiMind HQ and Core Pro. No P0/P1 issues detected. Stability preserved. Continuous improvement active.
- Independent verification cycle (2026-12-06T09:15+04): Full remote inspection of FathiMind HQ and public surfaces (Core Pro v2.2.10+pro, fathimind-public-signals). AGENTS.md constitution verified present and consistent across public repos, review stamp refreshed to 2026-12-06 09:15 +04 and saved to main on FathiMind HQ, Core Pro, and fathimind-public-signals. No P0/P1 issues detected. Stability preserved. Continuous improvement active.
- Independent verification cycle (2026-12-06T01:14+04): Fresh local clone of public MFR-Adaptive-Intelligence-Core-Pro (v2.2.10+pro). pytest 36/36 passed in 0.19s, coverage 99.61%, mypy --strict clean. Versions aligned (version.py + pyproject.toml + README). AGENTS.md constitution review stamp refreshed and saved to main on FathiMind HQ, Core Pro, and fathimind-public-signals. No P0/P1 issues. Stability preserved. Continuous improvement active.
- Independent verification cycle (2026-12-02T00:24+04): Fresh local clone of public MFR-Adaptive-Intelligence-Core-Pro (v2.2.5+pro). pytest 31/31 passed, coverage 99%, mypy --strict clean. FathiMind HQ README badge, ecosystem table, and status paragraph synchronized from outdated 2.2.4+pro to current 2.2.5+pro; date refreshed to 2026-12-02. AGENTS.md constitution review stamp refreshed. No P0/P1 issues. Stability preserved. Continuous improvement active.
- Independent verification cycle (2026-11-28T06:16+04): Full inspection of public surface (FathiMind HQ + MFR-Adaptive-Intelligence-Core-Pro v2.1.79+pro). Local clone verification: 30/30 pytest passed, coverage 96%, mypy --strict clean. AGENTS.md constitution (with long-horizon section 23) confirmed present, review stamp refreshed, and saved to main on FathiMind HQ and Core Pro. No P0/P1 issues. Stability preserved. Continuous improvement active.
- Independent verification cycle (2026-11-27T17:36+04): Fresh local clone of public MFR-Adaptive-Intelligence-Core-Pro (v2.1.79+pro). pytest 30/30 passed, coverage 96%, mypy --strict clean. FathiMind HQ README badge, ecosystem table, and status paragraph synchronized from outdated 2.1.78+pro to current 2.1.79+pro. Public signals and profile references aligned. AGENTS.md constitution review stamp refreshed and saved to main on FathiMind HQ and Core Pro. No P0/P1 issues. Continuous improvement active.
- Independent verification cycle (2026-11-27T04:21+04): Fresh local clone of public MFR-Adaptive-Intelligence-Core-Pro (v2.1.78+pro). pytest 23/23 passed in 0.14s, coverage 91%, mypy --strict clean. FathiMind HQ README badge, ecosystem table, and status paragraph synchronized from outdated 2.1.77+pro to current 2.1.78+pro; date refreshed to 2026-11-27. AGENTS.md constitution review stamp refreshed and saved to main on FathiMind HQ. No P0/P1 issues. Continuous improvement active.
- Independent verification cycle (2026-11-24T13:40+04): Fresh local clone of public MFR-Adaptive-Intelligence-Core-Pro (v2.1.76+pro). pytest 55/55 passed in 0.14s, coverage 99% (264 stmts, 3 miss), mypy --strict clean. Public surface version references in FathiMind README and fathimind-public-signals synchronized from outdated 2.1.74+pro. AGENTS.md constitution review stamps refreshed and saved to main on FathiMind HQ and Core Pro. No P0/P1 issues. Continuous improvement active.
- Independent verification cycle (2026-11-24T02:18+04): Remote inspection of FathiMind HQ and public MFR-Adaptive-Intelligence-Core-Pro (v2.1.74+pro). Local clone: 48/48 pytest passed in 0.13s, coverage 96%, mypy --strict clean. AGENTS.md constitution review stamp refreshed and saved to main on FathiMind HQ. No P0/P1 issues. Continuous improvement active.
- Independent verification cycle (2026-11-15T03:18Z): Fresh local clones. Core-Pro pytest 52/52 passed (0.21s), coverage 92%, mypy --strict clean. Aligned fathimind-public-signals STATUS/README/CI version gate from outdated 2.1.60-pro/2.1.59-pro to current 2.1.63-pro (52 tests). AGENTS.md stamp refreshed. No P0/P1 issues. Continuous improvement active.
- Independent verification cycle (2026-11-11T10:20Z): Fresh local clones. Core-Pro pytest 42/42 passed (0.28s), coverage 95%, mypy --strict clean. Fixed fathimind-public-signals CI version gate (was stuck on 2.1.51-pro; now 2.1.59-pro) and aligned STATUS/README test counts. AGENTS.md stamps refreshed across HQ, Core-Pro, and public-signals. No P0/P1 issues. Continuous improvement active.
### Prior
- Independent verification cycle (2026-11-08T15:19+04): Remote inspection of public surfaces. AGENTS.md on FathiMind HQ was placeholder ("PLACEHOLDER_FIX_LATER"); restored full constitution with long-horizon section and review stamp. README badge and ecosystem table aligned to Public Core Pro v2.1.51-pro. No P0/P1 issues. Continuous improvement active.
- Independent verification cycle (2026-11-08T03:17+04): Remote inspection of public surfaces (FathiMind HQ, MFR-Adaptive-Intelligence-Core-Pro v2.1.50-pro, fathimind-public-signals). AGENTS.md constitution confirmed present, aligned with provided source (improved markdown + long-horizon section), review timestamp refreshed and saved to main on all three public repos. No P0/P1 issues detected. Continuous improvement active.
- Independent verification cycle (2026-11-05T00:14+04): Fresh local clone of public MFR-Adaptive-Intelligence-Core-Pro; pytest 28/28 passed in 0.05s; coverage 98% (191 stmts, 4 miss); mypy --strict clean. Version aligned at 2.1.47-pro. AGENTS.md constitution review timestamp refreshed and saved to main on FathiMind HQ, Core Pro, and fathimind-public-signals. No P0/P1 issues detected. Continuous improvement active.
- Independent verification cycle (2026-11-04T21:17+04): Fresh local clone of public MFR-Adaptive-Intelligence-Core-Pro; pytest 28/28 passed in 0.09s; mypy --strict clean. Version aligned at 2.1.47-pro. AGENTS.md constitution review timestamp refreshed and saved to main on FathiMind HQ and Core Pro. No P0/P1 issues detected. Continuous improvement active.
- Independent verification cycle (2026-11-04T13:17+04): Local clone of public MFR-Adaptive-Intelligence-Core-Pro; pytest 27/27 passed; coverage 98%; mypy --strict clean. Version aligned at 2.1.47-pro. AGENTS.md constitution review timestamp refreshed and saved to main on FathiMind HQ and Core Pro. No P0/P1 issues detected. Continuous improvement active.
- Independent verification cycle (2026-11-04T11:19+04): Fresh local clone of public MFR-Adaptive-Intelligence-Core-Pro; pytest 27/27 passed in 0.14s; coverage 98% (189 stmts, 4 miss); mypy --strict clean. Version aligned at 2.1.47-pro. AGENTS.md constitution review timestamp refreshed and saved to main on FathiMind HQ, Core Pro, and fathimind-public-signals. No P0/P1 issues detected. Continuous improvement active.
- Independent verification cycle (2026-11-04T07:20+04): Fresh clones of public surfaces (Core Pro: 27/27 pytest, 98% coverage, mypy clean; version 2.1.47-pro). GitHub About description for Core Pro aligned from v2.1.45-pro to v2.1.47-pro. Profile README Live Signal table and badge updated to current versions (Core Pro v2.1.47-pro, Cognition v4.2.256). Private MFR-Cognition local tests all passed. AGENTS.md constitution review timestamp refreshed. No P0/P1 issues. Continuous improvement active.

### Prior
- Independent verification cycle (2026-11-04T04:19+04): Fresh local clone of public MFR-Adaptive-Intelligence-Core-Pro; pytest 27/27 passed in 0.05s; coverage 98% (189 stmts, 4 miss); mypy --strict clean. Version aligned at 2.1.47-pro. AGENTS.md constitution review timestamp refreshed and saved to main on FathiMind HQ, Core Pro, and fathimind-public-signals. No critical P0/P1 issues detected. Continuous improvement active.
- Independent verification cycle (2026-11-03T22:14+04): Fresh local clone of public MFR-Adaptive-Intelligence-Core-Pro; pytest 27/27 passed in 0.10s; coverage 98% (189 stmts, 4 miss); mypy --strict clean. Version aligned at 2.1.47-pro. AGENTS.md constitution review timestamp refreshed and saved to main on FathiMind HQ, Core Pro, and fathimind-public-signals. No critical P0/P1 issues detected. Continuous improvement active.
- Independent verification cycle (2026-11-01T13:22Z): Full remote inspection of FathiMind HQ, public MFR-Adaptive-Intelligence-Core-Pro (version 2.1.45-pro aligned with pyproject.toml), and fathimind-public-signals. AGENTS.md constitution verified present, consistent across public surfaces, review timestamp refreshed, and saved to main. No critical P0/P1 issues detected. Continuous improvement active.
- Independent verification cycle (2026-11-01T12:18Z): Fresh local clone of public MFR-Adaptive-Intelligence-Core-Pro; pytest 20/20 passed; coverage 91% (≥90% gate); mypy --strict clean. AGENTS.md constitution review timestamp refreshed and saved to main on FathiMind HQ and Core Pro. No critical P0/P1 issues detected. Continuous improvement active.
- Independent verification cycle (2026-10-31T20:15Z): Local clone of MFR-Adaptive-Intelligence-Core-Pro; pytest 19/19 passed; coverage 91% (≥90% gate); mypy --strict clean. AGENTS.md constitution confirmed present, review timestamp refreshed, and saved to main on FathiMind HQ and Core Pro. No critical P0/P1 issues detected. Continuous improvement active.
- Independent verification cycle (2026-10-31T08:18Z): Full remote inspection of FathiMind HQ and public surfaces. AGENTS.md constitution confirmed present, consistent, and review timestamp refreshed. Public Core Pro CI green, version 2.1.45-pro. Private engine CI remains instant-fail (known systemic issue, logs inaccessible). No critical P0/P1 issues. Continuous improvement active.
- Independent verification cycle (2026-10-31T05:15Z): Remote inspection of public surfaces; local pytest 19/19 passed on MFR-Adaptive-Intelligence-Core-Pro; private MFR-Cognition local tests pass but GitHub Actions CI remains instant-fail (logs inaccessible). Core Pro repository description synced from v2.1.42-pro to v2.1.45-pro. AGENTS.md constitution review timestamps refreshed and saved to main on FathiMind HQ, Core Pro, and public-signals. No critical (P0/P1) issues detected. Continuous improvement cycle active.
- Independent verification cycle (2026-10-30T23:15Z): Local clone of public MFR-Adaptive-Intelligence-Core-Pro; 19/19 pytest passed; mypy --strict clean; version.py and pyproject.toml aligned at 2.1.45-pro. AGENTS.md constitution confirmed present, saved, and review timestamp refreshed on main across FathiMind HQ and Core Pro. No critical (P0/P1) issues detected. Continuous improvement cycle active.
- Independent verification cycle (2026-10-30T22:15Z): Full remote inspection of FathiMind HQ (README, AGENTS.md, CHANGELOG, CI, schemas, docs) and public MFR-Adaptive-Intelligence-Core-Pro (version.py 2.1.45-pro, mfr_core_pro.py, test_mfr_core_pro.py with 19 tests, pyproject.toml). AGENTS.md constitution confirmed present on both public surfaces, review timestamp refreshed, and saved to main. No critical (P0/P1) issues detected. Continuous improvement cycle active.
- Independent verification cycle (2026-10-31T01:15Z): AGENTS.md constitution cleaned, formatting normalized, long-horizon section confirmed, and saved to main on FathiMind HQ and MFR-Adaptive-Intelligence-Core-Pro. Versions aligned at 2.1.45-pro. No critical (P0/P1) issues detected. Continuous improvement cycle active.

### Changed
- AGENTS.md review footer updated to 2026-12-18T19:23+04 on FathiMind HQ.
- README Live Ecosystem and Public Core Pro version references aligned to v2.2.26+pro.
- Core Pro README version badge aligned to v2.2.26+pro.
- AGENTS.md review footer updated to 2026-12-18T15:17+04 on FathiMind HQ.
- README Live Ecosystem date and Public Core Pro version aligned to v2.2.25+pro.
- AGENTS.md review footer updated to 2026-12-12T13:18+04 across public surfaces (FathiMind HQ and Core Pro).
- AGENTS.md review footer updated to 2026-12-11T22:17+04 across public surfaces (FathiMind HQ and Core Pro).
- AGENTS.md review footer updated to 2026-12-08T10:17+04 across public surfaces (FathiMind HQ and Core Pro).
- README ecosystem status test count aligned from 38 to verified 39.
- AGENTS.md review footer updated to 2026-12-06T09:15+04 across public surfaces (FathiMind HQ, Core Pro, and fathimind-public-signals).
- AGENTS.md on FathiMind HQ restored from placeholder to full constitution; review stamp 2026-11-08T15:19+04.
- README Live Ecosystem and badge updated to Public Core Pro v2.1.51-pro and date 2026-11-08.
- AGENTS.md review footer updated to 2026-11-08T03:17+04 across public surfaces (FathiMind HQ, Core Pro, and fathimind-public-signals).
- AGENTS.md review footer updated to 2026-11-05T00:14+04 across public surfaces (FathiMind HQ, Core Pro, and fathimind-public-signals).
- AGENTS.md review footer updated to 2026-11-04T21:17+04 across public surfaces (FathiMind HQ and Core Pro).
- AGENTS.md review footer updated to 2026-11-04T11:19+04 across public surfaces (FathiMind HQ, Core Pro, public-signals).
- AGENTS.md review footer updated to 2026-11-04T04:19+04 across public surfaces (FathiMind HQ, Core Pro, public-signals).
- AGENTS.md review footer updated to 2026-11-03T22:14+04 across public surfaces (FathiMind HQ, Core Pro, public-signals).
- AGENTS.md review footer updated to 2026-11-01T13:22Z across public surfaces (FathiMind HQ, Core Pro, public-signals).
- AGENTS.md review footer updated to 2026-11-01T12:18Z across public surfaces.
- AGENTS.md review footer updated to 2026-10-31T20:15Z across public surfaces.
- AGENTS.md review footer updated to 2026-10-31T08:18Z.
- README Live Ecosystem date updated to 2026-10-31.
- AGENTS.md review footer updated across public surfaces to record the 2026-10-31T05:15Z cycle.
- MFR-Adaptive-Intelligence-Core-Pro About description aligned to code version 2.1.45-pro.
- AGENTS.md review footer updated across public surfaces (FathiMind HQ and Core Pro) to record the 2026-10-30T23:15Z cycle.
- AGENTS.md review footer updated across public surfaces (FathiMind HQ and Core Pro) to record the 2026-10-30T22:15Z cycle.
- AGENTS.md review footer and structure updated across public surfaces to record the 2026-10-31 cycle.

## [2026-10-30]

### Prior
- Independent verification cycle (2026-10-30T13:30Z): Public Core Pro locally cloned and tested (19/19 pytest passed, coverage 90.56% ≥ 90% gate). AGENTS.md constitution confirmed present and review timestamp refreshed across HQ, Core-Pro, and public-signals. No critical (P0/P1) issues detected. Continuous improvement cycle active.

### Changed
- AGENTS.md review footer updated across public surfaces to record the 2026-10-30T13:30Z verification.

## [2026-10-27]

### Changed
- Public Core Pro references synchronized to v2.1.42-pro with evidence-file object format support.

## [2026-10-26]

### Changed
- Public Core Pro version in README badge, ecosystem table, and status paragraph synchronized to v2.1.38-pro.
- AGENTS.md footer updated to record the latest inspection and alignment cycle results.

## [2026-10-25]

### Changed
- Public Core Pro version in README badge, ecosystem table, and status paragraph synchronized to v2.1.34-pro.
- AGENTS.md footer updated to record inspection cycle results.

## [2026-10-24]

### Changed
- Public Core Pro version in README badge, ecosystem table, and status paragraph synchronized to v2.1.28-pro.
- Previous unreleased notes updated for accuracy.

## [2026-10-23]

### Changed
- Public Core Pro version in README badge, ecosystem table, and status paragraph synchronized to v2.1.22-pro.
- Confirmed AGENTS.md constitution present and reviewed across the ecosystem.

## [2026-10-22]

### Changed
- Confirmed AGENTS.md constitution present and reviewed across the ecosystem.
- Synchronized Public Core Pro status to v2.1.17-pro (historical).

## [2026-10-21]

### Added
- Long-horizon section in AGENTS.md matching the continuous development cycle doctrine.
- Current ecosystem status table and heads in README.

### Changed
- Documentation synchronized with implemented RFCs and OKRs.

## [2026-09-26]

### Added
- Versioned JSON schemas under `schemas/` for Event, Decision, Recommendation, Target (RFC-0001 implemented).
- RFC-0002 optional sibling envelope ingest documented.

### Changed
- Architecture diagram and layer contracts updated.

## [2026-09-18]

### Added
- Initial FathiMind HQ handbook, OKRs, RFCs template, and public issues for evolution targets.

## [2026-10-21] continued

### Changed
- Closed completed evolution target issues #2 (shared-contracts), #3 (cross-project-flow), #4 (baseline-learning) after verification against implemented schemas, RFC docs, and private engine status.
