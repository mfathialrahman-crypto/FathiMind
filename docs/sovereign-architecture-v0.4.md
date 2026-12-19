# SOVEREIGN CORE / MFR-SQRA — Architecture v0.4

## Purpose

One central intelligence and one sovereign governance plane, with independently scoped specialist authorities. Components have separate responsibilities; no agent or specialist may promote itself into a higher authority.

## Authority and responsibility model

```text
PROJECT OWNER — ROOT AUTHORITY
  Reserved human decisions: strategy, ownership, production, destructive actions,
  administrative grants, governance changes, root succession
                 |
SOVEREIGN CORE — CENTRAL INTELLIGENCE
  Environment model · cross-project reasoning · research · planning · prioritization
                 |
MFR-SQRA — GOVERNANCE + INDEPENDENT ASSURANCE
  Policy ownership · risk model · quality gates · security posture · audit findings
       |                         |
POLICY GATE                 EVIDENCE AUTHORITY
  Pre-execution control       Append-only application evidence
  Human approvals             Independent integrity checks
  Scope + policy binding      External anchoring is a separate future trust domain
       |                         ^
SOVEREIGN AGENT FABRIC          |
  Agent identities · scoped contracts · executor registry · revocation
       |                         |
FATHIMIND — ORCHESTRATION       |
  Project/workflow coordination |
       |                         |
SPECIALIST AUTHORITIES          |
  Security · Quality · Research · Engineering/Evolution · Recovery
       |                         |
PROJECTS / CONNECTORS / SANDBOX DESTINATIONS
  FathiMind · MFR-Cognition · SovereignEvolution · AetherMind · HelixMind
  GitHub · Cloudflare · Notion · future connectors
```

## Separation of duties

- Sovereign Core reasons and proposes. It does not issue its own authority.
- MFR-SQRA governs and independently inspects. It does not become the general-purpose executor.
- Policy Gate enforces the policy at the execution boundary. It is not the central intelligence.
- FathiMind coordinates workflows and projects; it cannot override governance.
- Specialist authorities produce scoped findings and recommendations, not self-issued permissions.
- Evidence Authority verifies records independently of the component that requested an action.
- Agents execute only the exact approved operation within the delegated scope.

## v0.4 implemented changes

The role hierarchy, reserved root actions, and safe autonomous capability set are encoded once in `src/sovereign-model.ts`; the root signature verifier consumes that reserved-action registry. Regression tests assert unique role IDs, ordered authority levels, and root-only powers.

1. **Named operator principals:** operator bearer tokens are mapped to explicit principal IDs using a hash map. Approval evidence records `operator:<principal-id>`; the generic `operator:authenticated` identity is removed.
2. **Full policy fingerprint:** the canonical complete policy document is SHA-256 fingerprinted at request creation and re-hashed before dispatch. A policy change invalidates an outstanding approval even if the version string was mistakenly left unchanged.
3. **Data classification:** destination classification is assigned by trusted deployment policy, not declared by the requesting agent. Agent identity must include that classification in its allowed scope. Current sandbox destination is classified `internal`; a public-only test principal is denied.
4. **Risk tier:** requests expose a derived tier (low/moderate/high/critical) using data classification and action sensitivity. Classification and risk are recorded with the request evidence.
5. **Independent sandbox destination store:** execution is now mediated by a dedicated `SandboxLedger` Durable Object. The read-only verifier queries that destination store directly; it no longer reads the executor's private receipt table. This is independent storage/read-back within the same Cloudflare account, not an independent external provider.
6. **CI coverage:** feature branches under `feat/sqra-*` trigger the non-deploy verification workflow.

## Approval and execution policy

- Public and internal reads may be auto-approved only when both the action and classification are explicitly allowed by policy and the agent's classification scope.
- Confidential and restricted data are not in the current sandbox allowlist.
- Writes, sends, deletes, and transfers require a named operator principal in the sandbox policy.
- Production deployment, merge to main, permanent deletion, administrative grants, asset transfer, root succession, governance disablement, and strategic changes remain reserved root decisions. The v0.3 signature verifier is a cryptographic primitive; until it is pinned and wired into every reserved action boundary, those actions are not implemented as executable capabilities.
- Safe development continues on isolated branches: research, tests, documentation, static analysis, and reversible fixes.
- Production deployment, merges, permission expansion, and irreversible actions remain outside autonomous execution.

## Evidence limitations

The hash chain detects modification of retained events during verification. It does not prevent a Cloudflare account owner or deployment administrator from deleting or replacing the entire Durable Object. External WORM storage, independent account ownership, signed checkpoints, and third-party timestamping are not implemented in v0.4.

## Explicit non-goals

This version does not deploy Cloudflare resources, enable live GitHub/email/payment/transfer adapters, grant additional OAuth scopes, merge to main, or change project ownership. No biometric data is stored. A future passkey/WebAuthn enrollment flow must keep biometric verification local to the user's device and bind a signed challenge to the exact decision and payload digest.

## Release gates still open

- Pin the root public key in an owner-controlled trust store and implement key enrollment, rotation, revocation, and recovery.
- Add a durable one-use decision/nonce registry with atomic replay rejection.
- Enforce root signatures at every reserved-action boundary.
- Add external evidence anchoring and retention controls.
- Add connector-specific provider-side read-back verifiers and idempotency/reconciliation.
- Add revocation propagation, data-label coverage tests, concurrency/replay tests, threat model, rollback plan, and staging validation.
- Run generated Cloudflare type-check, Workers runtime tests, and non-deploy build in CI before claiming v0.4 verification.
