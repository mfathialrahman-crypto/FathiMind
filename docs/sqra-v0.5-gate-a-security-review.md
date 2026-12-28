# SQRA v0.5 — Gate A Security Review and Evidence

Review date: 2026-12-19  
Reviewed branch: `feat/sqra-v0.5-root-enforcement-20261219`  
Reviewed head before this audit document: `bb21983901397f2493542dc64900891971050311`  
Baseline: PR #17 / v0.4.  
Disposition: **Gate A remains BLOCKED. This review is not a production-readiness approval.**

## 1. Verified implementation

- The root decision contract uses P-256 ECDSA and canonical JSON.
- A decision binds protocol, audience, key ID, decision ID, nonce, issuance/expiry, reserved action, target, payload SHA-256, policy version, full policy digest, and approve/deny value.
- The configured trust registry resolver checks key ID uniqueness, active status, activation time, public-only JWK material, and SHA-256 fingerprint.
- Root dispatch validates the signed decision against the current target, payload digest, and full current policy digest.
- A Durable Object SQLite ledger enforces unique decision IDs and nonces under serialized execution; expired claims are pruned before new claims, duplicate claims return 409, and storage failures return 503 rather than being mislabeled as replay.
- Ordinary agent request creation accepts only the five configured non-root actions. Reserved root actions are rejected by that path.
- A verified root decision is deliberately stopped with HTTP 501 because no privileged adapter exists. This is a no-side-effect boundary, not successful execution.
- The trust registry in the checked configuration is empty. No owner root key is enrolled.
- Sandbox receipts are stored separately from the executor and read back by a verifier, but these components remain in the same Cloudflare account/application trust domain.
- Evidence is append-only within the EvidenceVault Durable Object and hash-chain verified on read. It is not externally anchored and is not resistant to an account administrator deleting/recreating the store.
- Runtime and package metadata are aligned to v0.5.

## 2. Exact CI evidence

Latest checked head before this document:
`bb21983901397f2493542dc64900891971050311`

GitHub Actions run #71:
https://github.com/mfathialrahman-crypto/FathiMind/actions/runs/50472912284

Observed result: **completed / success**.

The completed `verify` job reports success for:
1. Checkout and Node.js setup.
2. npm dependency installation.
3. Cloudflare generated types and TypeScript type-check.
4. Workers-runtime security tests.
5. Cloudflare Worker build (no deploy step).

Earlier Gate A head `c3a49e23240f9fbd2cba6d3a0b7c92fdcf54e8f3` passed 28/28 Workers tests. The latest run #71 also completed the test step successfully; preserve its run record as the authoritative exact-head CI evidence.

## 3. Security tests present

- Valid P-256 decision accepted against a matching active registry key.
- Target/action substitution rejected.
- Payload tampering rejected.
- Expired, overlong, and future-issued decisions rejected.
- Denial decisions and mismatched key IDs rejected.
- Empty registry and caller-generated unregistered key rejected.
- Revoked, retired, future-activation, duplicate-ID, and fingerprint-substituted keys rejected.
- Private scalar material rejected in the public-key registry.
- Empty-registry root dispatch rejected without side effects.
- Reserved root action names rejected by ordinary agent request route.
- Concurrent replay of the same root decision/nonce rejected atomically.
- Reuse of a nonce under another decision ID rejected.
- Expired root replay claims are pruned before accepting a new claim; unavailable replay-ledger storage is surfaced as 503.
- Existing policy tests cover agent auth, destination and classification scopes, policy drift, payload substitution, approval expiry, concurrent dispatch replay, evidence chain verification, and destination read-back.

## 4.1 Independent finding SQRA-018-AUTH-01 — remediation in progress

The independent review found that unauthenticated invalid root submissions were appended to the durable EvidenceVault, allowing request-to-storage amplification.

Remediation committed on the v0.5 branch:
- Invalid/untrusted root submissions now return 403 without writing a durable evidence event.
- The regression test sends five distinct unauthenticated invalid root submissions and verifies that the EvidenceVault event total remains unchanged.
- This removes the identified persistent-write amplification path. It does not replace edge-level rate limiting or prove resistance to CPU/network flooding.
- Verified on exact reviewed head `d8c1b35b84ebff74f3a45897dfd34b82c06a6e50` by GitHub Actions run `52203386178`: dependency installation PASS, Cloudflare type generation + TypeScript PASS, Workers-runtime tests **30/30 PASS** (3 files), and Worker build PASS. This verifies the bounded-evidence regression on that exact head. The mitigation still does not replace edge-level rate limiting or prove resistance to CPU/network flooding.

## 4. Residual blockers — no false completion

### A. Root owner key ceremony — NOT IMPLEMENTED
No owner-controlled key enrollment, out-of-band fingerprint confirmation, rotation, revocation authorization, recovery, or dual-control ceremony exists. Registry is empty in configuration. The current registry is configuration-bound, not an independently administered owner trust root.

### B. Human identity — NOT IMPLEMENTED
Operator IDs are bearer-token identities. There is no WebAuthn/Passkey registration, challenge validation, user verification requirement, credential revocation, or recovery flow. A bearer token does not prove the human holder.

### C. Independent evidence — NOT IMPLEMENTED
EvidenceVault is a Durable Object in the same account trust domain. No external WORM/object-lock anchor, independent signing service, transparency log, or periodic signed checkpoint publication is configured.

### D. Fault-injection and recovery — INCOMPLETE
The current test suite does not comprehensively inject trust-registry outage, replay-ledger outage, evidence append failure before/after claim, partial dispatch, verifier outage, and reconciliation races. The implementation fails closed in several paths, but fail-closed behavior is not equivalent to proven recovery.

### E. Privileged adapters — INTENTIONALLY ABSENT
No adapter exists for merge, deploy, deletion, permission changes, transfer, or other reserved actions. HTTP 501 is the expected safe result after valid verification. Do not enable real privileged execution in this gate.

### F. Build reproducibility — PARTIAL
Workflow uses `npm install --legacy-peer-deps`; a committed lockfile and `npm ci` reproducibility gate are not yet established.

### G. Monitoring intelligence — NOT IMPLEMENTED
No cross-repository inventory collector, agent behavior baseline, anomaly scoring, regression trend engine, or evidence-correlated quality dashboard is delivered by Gate A.

## 5. Required next acceptance gates

1. Owner key ceremony specification and independently verified key enrollment, rotation, revocation, and recovery.
2. WebAuthn/Passkey service and challenge-to-decision binding, with recovery and revocation tests.
3. Fault-injection suite for every trust, replay, evidence, executor, verifier, and reconciliation boundary.
4. External evidence anchoring in a separately administered trust domain, with signed checkpoints and independent verification.
5. Reproducible dependency lock and CI using `npm ci`.
6. Full route/binding review and negative tests proving every reserved action remains blocked unless a future adapter independently enforces root verification.
7. Separate SQRA monitoring milestone; do not represent Gate A as the intelligence-monitoring deliverable.

## 6. Safety and release decision

- PR #18 remains Draft and open.
- PR #17 remains the preserved v0.4 baseline.
- No merge, production deployment, owner-key enrollment, permission expansion, or privileged adapter activation is authorized by this review.
- **Gate A status: BLOCKED / PARTIALLY IMPLEMENTED.**
- **Production readiness: NOT APPROVED.**
