# SQRA Root Authority Protocol v0.3 — implementation contract

**Implementation state:** a P-256 ECDSA decision-verification module and regression tests are added on an isolated branch. They are not yet wired into PolicyCoordinator and do not yet create an active root lock on a deployment.

## Authority hierarchy
1. Root Authority (project owner): sole authority for reserved irreversible and strategic decisions.
2. Sovereign Governance: enforces the authority contract, records decisions, and rejects unauthorized escalation.
3. Central Intelligence: researches, evaluates, plans, tests, and proposes changes; it cannot grant itself authority.
4. Specialized authorities: security, quality, audit, research, development, evidence, and recovery.
5. Agents and executors: operate only within explicit, expiring scopes.

## Reserved root decisions
Merge to main, production deployment, permanent deletion, administrative permission grants, security-policy changes, asset transfer, project closure, strategic direction changes, root succession, and disabling governance require a cryptographically verified root decision bound to the exact operation.

An agent, operator token, CI workflow, maintainer, or another project cannot approve these actions by itself.

## Signature contract
The new src/root-authority.ts module verifies a P-256 ECDSA signature over canonical JSON. The signed decision binds protocol and audience, pinned root key ID, unique decision ID and nonce, issue and expiry timestamps (maximum 120 seconds), action and exact target, SHA-256 digest of the exact payload, policy version, and explicit approve/deny decision.

Any mismatch, expiry, malformed signature, or altered payload fails closed. test/root-authority.test.ts covers valid signatures, target/action substitution, tampering, expiry, future timestamps, denial, and key-ID mismatch.

## Enforcement boundary
This module is a cryptographic verifier, not yet a complete authorization service. Before it protects live project actions, integration must pin the root public key outside agent-controlled storage; add a durable one-use nonce/decision ledger with atomic replay rejection; require a valid root signature at every reserved-action execution boundary; make the operator credential insufficient for reserved actions; add key rotation/revocation and owner-controlled recovery; and test concurrent replay, stale policy, revocation, recovery, and bypass attempts.

No biometric image or fingerprint template is collected or stored. Face ID/Touch ID can unlock a device-held passkey; the server receives a cryptographic assertion, not biometric data. This branch's P-256 signature contract is a cryptographic foundation, not a claim that Face ID or WebAuthn enrollment is already implemented.

## Continuous development
Safe autonomous work includes research, documentation, tests, static analysis, isolated branch changes, and non-destructive fixes. Permission expansion, policy changes, and sensitive architecture changes require approval. Reserved decisions remain root-only. Emergency mode freezes privileged execution and deployment while allowing read-only inspection and isolated tests to continue.

## Deployment boundary
The existing v0.2 Worker remains sandbox-only. This v0.3 branch does not deploy Cloudflare resources, modify main, merge PRs, grant permissions, or activate production adapters. The connected Cloudflare authorization remains account-read only.