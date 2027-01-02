# Changelog

All notable changes to the FathiMind handbook and shared contracts are documented here.

The format is based on Keep a Changelog, and this project adheres to semantic versioning where applicable for the handbook.

## [Unreleased]
### Added
- Reference implementation of RFC-0003 side-effect ledger (`src/side_effect_ledger.py`) with state machine, approval binding, UNKNOWN recovery, and independent verifier confirmation. 10 new tests covering timeout→UNKNOWN, duplicate idempotency, reconciliation, expired/mismatched approval rejection, and verifier-only CONFIRMED. Existing handbook tests remain green (14/14 total). Merged via PR #21.

### Documented
- Independent verification cycle (2027-01-02 16:20 +04): Fresh sandbox re-verification (fresh clones + pytest). FathiMind HQ 14/14. Core Pro v2.2.28+pro: 58/58 with 100% coverage. Public signals 6/6. Constitution stamp updated and saved to main. No functional changes.
- Independent verification cycle (2027-01-02 10:18 +04): Fresh sandbox re-verification. FathiMind HQ 14/14 pytest. Core Pro v2.2.28+pro: 58/58 with 100% coverage, mypy --strict clean. Public signals 6/6. Private layers (psutil installed): HelixMind 104/104, AetherMind 58/58, SovereignEvolution 158/158, MFR-Cognition green. Constitution stamp updated and saved to main. No functional changes.
- Independent verification cycle (2027-01-02 06:16 +04): Fresh sandbox re-verification. FathiMind HQ 14/14 pytest. Core Pro v2.2.28+pro: 58/58 with 100% coverage, mypy --strict clean. Public signals 6/6. Benchmark ~88.9 ms/1000. Constitution stamp updated and saved to main. No functional changes.
- Independent verification cycle (2027-01-01 15:17 +04): Fresh sandbox re-verification. FathiMind HQ 14/14 pytest. Core Pro 54/54 with 100% coverage, mypy --strict clean. Benchmark ~56.3 ms/1000. Public signals 6/6. Constitution stamp updated and saved to main. No functional changes.
- Independent verification cycle (2026-12-31 20:22 +04): Fresh sandbox re-verification. FathiMind HQ 14/14 pytest. Constitution confirmed present with LONG HORIZON. No functional changes. Saved to main.
- Constitution refresh (2026-12-31 18:36 +04): AGENTS.md cleaned (formatting artifacts removed), section 23 LONG HORIZON made explicit from operator instructions. No functional changes. Prior verification status retained.
- Independent verification cycle (2026-12-31 16:25 +04): Fresh sandbox re-verification. FathiMind HQ 14/14 pytest, mypy --strict clean. Core Pro 54/54 with 100% coverage, mypy clean. Public signals 6/6. No P0/P1. Constitution stamp updated and saved.
- Independent verification cycle (2026-12-31 12:25 +04): Fresh sandbox re-verification. FathiMind HQ 14/14 pytest, mypy --strict clean. Core Pro 54/54 with 100% coverage, mypy clean. Public signals 6/6. No P0/P1. Constitution stamp updated and saved.
- Independent verification cycle (2026-12-30T18:40+04): Merged side-effect ledger reference. Local handbook tests 14/14 pytest passed. Constitution present and consistent. Continuous improvement active.

## 2026-12-28 (09:18 +04)
- AGENTS.md stamped with fresh independent local verification cycle on HQ. Handbook 4/4 pytest; Core Pro 54/54 pytest, 100% coverage, mypy --strict clean. Constitution confirmed present and saved to main. Public Core Pro v2.2.27+pro. No functional changes.

## 2026-12-27 (20:21 +04)
- AGENTS.md stamped with fresh independent remote verification cycle on HQ, Core Pro, and public-signals. Constitution confirmed present, consistent, and saved to main. Public Core Pro v2.2.27+pro. No functional changes.

## 2026-12-27 (10:17 +04)
- AGENTS.md stamped with fresh independent local verification cycle on HQ. Handbook 4/4 pytest; Core Pro 54/54 pytest, mypy --strict clean. Constitution confirmed present and saved to main. Public Core Pro v2.2.27+pro. No functional changes.

## 2026-12-27 (09:16 +04)
- AGENTS.md stamped with fresh independent remote verification cycle on HQ. Constitution confirmed present and consistent and saved to main. Public Core Pro v2.2.27+pro. No functional changes.

## 2026-12-26 (17:29 +04)
- AGENTS.md stamped with fresh independent local verification cycle on HQ, Core Pro, and public-signals. Local clone: 54/54 pytest, 100% coverage, mypy --strict clean. Constitution confirmed present and saved to main. No functional changes.

## 2026-12-24 (15:17 +04)
- AGENTS.md stamped with fresh independent remote verification cycle on HQ. Constitution confirmed present and consistent and saved to main. Public Core Pro v2.2.27+pro. No functional changes.

## 2026-12-23 (16:25 +04)
- AGENTS.md stamped with fresh independent local verification cycle on HQ and public Core Pro. Local clone (SHA 827999b): 52/52 pytest, 99% coverage, mypy --strict clean. Constitution confirmed present and saved to main. Versions aligned. No functional changes.

## 2026-12-23 (13:17 +04)
- AGENTS.md stamped with fresh independent local verification cycle on HQ and public Core Pro. Local clone (SHA 8b0ebdc): 52/52 pytest, 99% coverage, mypy --strict clean. Constitution confirmed present and saved to main. Versions aligned. No functional changes.

## 2026-12-23 (06:20 +04)
- AGENTS.md stamped with fresh independent local verification cycle on HQ and public Core Pro. Local clone: 52/52 pytest, 99% coverage, mypy --strict clean. Constitution confirmed present and saved to main. Versions aligned. No functional changes.

## 2026-12-21 (15:17 +04)
- AGENTS.md stamped with fresh independent local verification cycle on HQ. Local clone of public Core Pro: 52/52 pytest, 99% coverage, mypy --strict clean. Constitution confirmed present and saved to main. Versions aligned. No functional changes.

## 2026-12-21 (11:25 +04)
- AGENTS.md stamped with fresh independent local verification cycle on HQ and public Core Pro. Local clone: 52/52 pytest, 99% coverage. Constitution confirmed present and saved to main. Versions aligned. No functional changes.

## 2026-12-21 (10:19 +04)
- AGENTS.md stamped with fresh independent verification cycle linking to public Core Pro status.
