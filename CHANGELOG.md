# Changelog

All notable changes to the FathiMind handbook and shared contracts are documented here.

The format is based on Keep a Changelog, and this project adheres to semantic versioning where applicable for the handbook.

## [Unreleased]
### Documented
- Independent verification cycle (2026-12-28T09:18+04): Fresh local clones of FathiMind HQ and public MFR-Adaptive-Intelligence-Core-Pro (v2.2.27+pro). Handbook 4/4 pytest passed. Core Pro 54/54 pytest, 100% coverage on mfr_core_pro.py, mypy --strict clean. AGENTS.md constitution review stamp refreshed to 2026-12-28 09:18 +04 and saved to main. Constitution consistent. No P0/P1. Continuous improvement active.
- Independent verification cycle (2026-12-27T20:21+04): Remote inspection of public surface (FathiMind HQ, MFR-Adaptive-Intelligence-Core-Pro v2.2.27+pro, fathimind-public-signals). AGENTS.md constitution review stamp refreshed to 2026-12-27 20:21 +04 and saved to main on all three public repos. Constitution present and consistent. No P0/P1. Open issue #13 remains. Continuous improvement active.

### Added
- RFC-0003 and `schemas/side_effect.schema.json`: externally verified side-effect ledger with UNKNOWN recovery state (addresses issue #13).
- Design notes in `docs/side_effect_ledger.md`.
- Reference implementation `scripts/side_effect_ledger.py` with fail-closed validation, allowed state transitions (UNKNOWN not auto-retryable), and tests. Handbook suite now 12/12 pytest pass.

(Truncated for this update; full history preserved in previous commits. See main for complete prior entries.)
