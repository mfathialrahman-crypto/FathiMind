# MFR-SQRA v0.5 — Engineering Constitution and Release Contract

**Status:** Approved engineering baseline; implementation in progress  
**Baseline:** PR #17 / v0.4 — preserved, not merged, not deployed  
**Development branch:** `feat/sqra-v0.5-root-enforcement-20261219`  
**Release rule:** No capability is complete until implementation, adversarial tests, CI evidence, and reviewable operational proof all exist.

## 1. Mission and non-negotiable invariants

MFR-SQRA is the independent governance and assurance authority for the Sovereign Intelligence environment. It is not the central reasoning engine, project orchestrator, or executor.

1. Deny by default. Missing, stale, invalid, ambiguous, or unavailable authorization means no privileged effect.
2. Root authority belongs to the project owner. No agent, operator token, CI job, maintainer, or service may manufacture or delegate root authority.
3. Policy evaluation, approval, execution, verification, and evidence custody are separate responsibilities.
4. Every authorization binds the exact action, target, payload digest, policy version, audience, expiry, unique decision ID, and nonce.
5. The enforcement point must independently verify authorization immediately before the protected effect. A UI check or upstream-only check is insufficient.
6. Unknown execution outcomes are never automatically retried. Reconcile from destination evidence first.
7. Evidence failure blocks privileged execution unless an explicitly approved, documented emergency policy says otherwise. There is no silent bypass.
8. Autonomous changes are restricted to isolated branches and reversible, non-production work. Merge, deployment, permanent deletion, ownership, permission escalation, policy weakening, and governance shutdown remain root-reserved.
9. No production connector is enabled by this release contract. Sandbox evidence is not production assurance.
10. No claim of security, identity, independence, or completion may exceed the evidence actually collected.

## 2. Final authority model

| Layer | Responsibility | Explicit prohibition |
|---|---|---|
| Root Authority | Owner-controlled reserved decisions and key lifecycle | Cannot be delegated to agents |
| Sovereign Core | Reason, research, plan, prioritize, propose | Cannot approve its own proposals or execute privileged actions |
| MFR-SQRA | Independent audit, quality, risk, assurance, incident assessment | Cannot modify projects or approve its own findings |
| Policy Gate | Deterministic policy evaluation and permit enforcement | Cannot change policy or self-grant authority |
| FathiMind | Workflow orchestration and routing | Cannot override governance |
| Specialist authorities | Domain checks and scoped evidence | Cannot expand their own scope |
| Executors | Perform one explicitly permitted operation | Cannot approve, reinterpret, or broaden a permit |
| Evidence Authority | Append-only evidence custody and independent verification | Cannot authorize the operation it records |

**Decision:** SQRA is the control/assurance plane. Sovereign Core is the intelligence plane. FathiMind is the orchestration plane. Executors are the effect plane. Evidence is a separately controlled plane.

## 3. Security architecture

### 3.1 Root trust and decision enforcement

- Maintain a root-key registry with immutable key IDs, public-key fingerprints, status (active, revoked, retired), activation time, and rotation/revocation history.
- The verifier resolves the key ID from the trusted registry; callers cannot supply an arbitrary trusted public key.
- Root decisions use P-256 ECDSA/SHA-256 and canonical JSON. The signed envelope binds protocol, audience, key ID, decision ID, nonce, issue/expiry times, reserved action, exact resource target, payload SHA-256, policy digest/version, and approve/deny.
- Enforce a maximum 120-second decision lifetime and bounded clock skew.
- A durable one-use ledger atomically claims both decision ID and nonce. Unique constraints reject replay and concurrent reuse.
- Key rotation requires authorization from the currently trusted root. Revocation takes effect before subsequent privileged operations. Recovery is a separately specified owner-controlled ceremony; no agent-controlled recovery.
- The verifier is called at the final enforcement boundary, not merely during request creation or UI approval.
- Any failure to resolve trust, verify signature, claim nonce, confirm policy digest, or record required evidence fails closed.

### 3.2 Human identity assurance

- WebAuthn/passkeys provide phishing-resistant user presence/verification for root ceremonies.
- The server stores credential public keys and credential metadata, never biometric templates or Face ID/Touch ID data.
- The signed root decision is bound to the exact operation digest and challenge; approval of one payload cannot authorize another.
- Enrollment, additional authenticators, revocation, lost-device recovery, and account recovery are separate audited flows.
- A bearer token or operator ID is not proof of root identity.

### 3.3 Execution and idempotency

- A permit is short-lived, audience-bound, destination-bound, action-bound, payload-bound, and policy-bound.
- Executors validate the permit independently and reject unsupported destinations/actions.
- Each operation has an idempotency key. The destination ledger atomically records effect identity and nonce.
- State machine: `REQUESTED → POLICY_CHECKED → APPROVAL_PENDING → APPROVED → AUTHORIZED → EXECUTING → VERIFIED`; terminal alternatives: `DENIED`, `EXPIRED`, `REJECTED`, `UNKNOWN`.
- `UNKNOWN` is non-retryable. Reconciliation reads destination-side evidence and may move to `VERIFIED` or remain `UNKNOWN`; it never repeats the effect.
- State transitions use conditional/atomic writes. Duplicate or stale transitions are rejected.

### 3.4 Evidence and independent verification

- Record request, policy digest, decision envelope digest, key ID, approval assertion reference, permit digest, executor identity, destination receipt, verifier result, and state transitions.
- Hash chains detect alteration but do not prevent privileged deletion or wholesale replacement.
- Therefore the external evidence anchor must be outside the normal Cloudflare account administration boundary, independently credentialed, append-only/WORM where supported, and periodically checkpointed with signed roots.
- The verifier must obtain evidence from the destination or a separately controlled evidence source, not trust the executor's self-report.
- Evidence outage, mismatch, deletion, truncation, and rollback are explicit test cases and incident states.

## 4. Runtime components and contracts

| Component | Owns | Must not own |
|---|---|---|
| RootTrustRegistry | Trusted root public keys and lifecycle | Project execution |
| RootDecisionVerifier | Signature, target, payload, policy and time validation | Key enrollment or execution |
| RootReplayLedger | Atomic one-time decision/nonce claims | Policy decisions |
| PolicyCoordinator | Policy snapshot, risk classification, request state | Root-key trust |
| PolicyGate | Final permit decision at enforcement boundary | Human identity enrollment |
| Executor Adapter | One destination effect and destination idempotency | Approval or policy interpretation |
| Evidence Authority | Append-only events and signed checkpoints | Authorization |
| Independent Verifier | Destination read-back and evidence integrity | Execution |
| Identity Broker | WebAuthn challenge/credential verification | Project policy |
| Monitor | CI, repository, agent, policy and evidence telemetry | Autonomous permission expansion |
| Recovery Controller | Freeze, isolate, reconcile and restore | Bypass of root authorization |

All internal service contracts are versioned, typed, authenticated service-to-service, and deny unknown fields/actions. No component accepts a caller-provided trust anchor.

## 5. v0.5 implementation sequence

### Gate A — Root Authority Enforcement (first; blocks all later privileged adapters)
- Pin root trust in a controlled registry.
- Implement atomic replay ledger.
- Bind verifier into every existing reserved-action entry point and every executor adapter.
- Add explicit reserved-action dispatcher. If no production adapter exists, return `NOT_IMPLEMENTED` without side effects.
- Prove all alternative routes deny by default.
- Tests: trusted key, untrusted key, signature substitution, target substitution, payload substitution, stale policy, expiry, future issue time, duplicate ID, duplicate nonce, concurrent replay, revoked key, missing registry, verifier outage, evidence outage, alternate-route bypass.

### Gate B — Human Identity Assurance
- Implement WebAuthn challenge, assertion verification, origin/RP-ID validation, user verification, credential registry, revocation and recovery.
- Bind the assertion to the exact root decision digest.
- Test wrong origin, wrong RP ID, wrong challenge, stale challenge, credential revocation, duplicate assertion, recovery abuse, and session substitution.

### Gate C — Independent Evidence
- Select and provision an external append-only evidence destination under a separately controlled identity.
- Add signed checkpoints, monotonic sequence, retention/restore checks, external verification and exportable incident bundles.
- Test deletion, truncation, rewrite, rollback, credential compromise simulation, destination outage and checkpoint mismatch.

### Gate D — Sovereign Intelligence Monitoring
- Collect repository/branch/PR state, CI checks, test coverage and mutation results, dependency/security findings, policy drift, agent scope changes, execution anomalies, and evidence health.
- Normalize findings into severity, confidence, affected asset, proof, containment recommendation, and owner decision required.
- Monitor is read-only by default. It may freeze a compromised workflow only under a pre-authorized containment policy; it cannot grant permissions or deploy fixes.

### Gate E — Safe Autonomous Engineering
- Permit read, analysis, tests, documentation, static checks, and reversible isolated-branch fixes.
- Require a clean branch, scoped file allowlist, signed change manifest, test evidence, and independent review.
- Prohibit autonomous merge, production deployment, secrets access, permission expansion, policy weakening, permanent deletion, and root succession.
- Every write is attributable, reversible where possible, and linked to a task and evidence record.

## 6. Adversarial acceptance matrix

A release candidate must demonstrate, with automated tests and captured CI evidence:

1. Valid signature from an untrusted key is denied.
2. Valid signature for a different action, target, payload, policy, or audience is denied.
3. Expired, future-dated, malformed, revoked-key, and overlong decisions are denied.
4. Decision ID and nonce replay are denied, including concurrent races.
5. Policy change between approval and execution is denied.
6. Agent-supplied classification, role, or privilege escalation is ignored/denied.
7. Every alternate route to a reserved action is denied without a valid root decision.
8. Verifier, trust registry, replay ledger, or mandatory evidence outage fails closed.
9. Destination timeout after possible effect becomes UNKNOWN; no automatic second execution occurs.
10. Evidence deletion, rewrite, truncation, or rollback is detected by an independent checkpoint.
11. Revoked human credentials and invalid WebAuthn assertions are denied.
12. Autonomous engineering cannot merge, deploy, change permissions, or weaken policy.

Tests must include negative cases, concurrency, fault injection, and mutation tests where practical. A passing happy-path suite alone is not acceptance.

## 7. Release gates and evidence

A gate is **PASS** only when all are true:
- Implementation exists in the candidate branch.
- Unit, integration, adversarial, and regression tests pass.
- Type checking and production build pass.
- CI run is green on the exact commit SHA.
- Test report and relevant logs are retained.
- Security review confirms the enforcement boundary and bypass coverage.
- Evidence includes commit SHA, test run URL, test counts, failures, and unresolved limitations.

Gate states: `NOT_STARTED`, `IN_PROGRESS`, `BLOCKED`, `PASS`, `WAIVED_BY_ROOT`. Waivers require a signed, scoped, expiring root decision and cannot waive a fundamental deny-by-default invariant.

**v0.5 release acceptance:** Gates A–E are implemented to the scope declared in the release candidate; all applicable adversarial tests pass; no critical/high unresolved findings; CI green; operational runbook and rollback tested. A sandbox-only implementation must be labelled sandbox-only and must not be described as production-ready.

## 8. Operational response and recovery

- On suspected compromise: freeze privileged execution and deployments; preserve read-only inspection; revoke affected credentials; capture evidence; identify blast radius; verify destination effects; restore from trusted checkpoints.
- Do not erase evidence or automatically retry unknown operations.
- Recovery requires two distinct records: incident containment evidence and owner-authorized recovery decision.
- Rollback returns to the last known-good immutable release; it does not silently restore revoked keys or old privileges.
- Every incident ends with a root-cause report, corrective action, regression test, and closure evidence.

## 9. Engineering operating rules

- One active v0.5 development branch; no parallel feature branches without a documented dependency.
- PR #17 remains the immutable reference baseline until a separately authorized merge decision.
- Every task has: scope, threat addressed, files changed, tests added, CI run, evidence, residual risk, and status.
- Prefer cohesive commits and complete vertical slices over scattered micro-edits.
- No version bump, release claim, merge, deployment, credential change, or permission expansion without its corresponding gate and authorization.
- The development loop is: inspect → implement → adversarial test → typecheck/build → CI → independent review → evidence → next gate.
- Failed checks trigger targeted repair and a full relevant rerun; do not relabel the entire project as failed.
- Do not create recurring reports or claim background monitoring unless an actual scheduled workflow/automation is configured and verified.

## 10. Current verified baseline and limitations

- PR #17 remains the v0.4 baseline; this branch was created from its development head.
- `src/root-authority.ts` currently verifies P-256 signatures against a public JWK supplied by the caller. It does not itself establish a trusted root registry or prevent replay.
- `PolicyCoordinator.approve` currently records operator approval; `dispatch` issues a sandbox permit without calling the root verifier.
- Existing reserved-action names are defined in `src/sovereign-model.ts`, but there are no production adapters for those actions in the current Worker.
- Existing evidence is stored in a Cloudflare Durable Object in the same account boundary. The hash chain is tamper-evident only relative to a retained trusted checkpoint; it is not independent WORM storage.
- WebAuthn, external evidence anchoring, production adapters, and autonomous monitoring are not claimed implemented by this contract.
- No merge or production deployment is authorized by this document.

**Final rule:** The system earns authority through verified controls and evidence. Architecture documents, test counts, agent counts, and labels do not substitute for enforcement.
