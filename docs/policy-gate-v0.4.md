# MFR-SQRA Policy Gate v0.4

**Status:** isolated implementation branch; sandbox-only; no deployment.
**Purpose:** enforce bounded execution policy while keeping central intelligence, governance, execution, and evidence responsibilities separate.

## Trust path

```text
Agent identity
  -> Worker authentication
  -> PolicyCoordinator (full policy fingerprint + classification + risk)
  -> named human operator approval where required
  -> short-lived single-use permit
  -> SandboxExecutor
  -> SandboxLedger (separate destination Durable Object and storage)
  -> SandboxVerifier (read-only query to SandboxLedger)
  -> CONFIRMED only after destination-side read-back
  -> EvidenceVault (separate evidence Durable Object)
```

The verifier no longer reads the executor's internal receipt table. It reads the dedicated destination ledger's independently stored receipt. This is independent read-back within the same Cloudflare account and application trust domain; it is not an independent external provider or third-party attestation.

## v0.4 controls

- **Individual operator identity:** OPERATOR_TOKEN_HASHES maps token hashes to explicit principal IDs. Approval and reconciliation evidence records the configured principal ID, not the generic operator:authenticated label. The ID is mapped to a bearer-token hash in deployment configuration; it is a named credential identity, not yet a passkey-backed proof of the human holder.
- **Complete policy fingerprint:** canonical SHA-256 of the complete policy document is stored with each request and recomputed before dispatch. Policy drift invalidates approval even when the version string was not incremented.
- **Data classification:** trusted deployment policy assigns a classification to each destination. The agent must hold that classification in its registered scope. Agents cannot self-label the destination's data.
- **Risk tiers:** low, moderate, high, critical. Destination classification and action sensitivity contribute to the derived tier.
- **Classification-aware auto approval:** read is auto-approved only when action and classification are explicitly listed by policy and the agent is authorized for that classification.
- **Independent sandbox destination:** SandboxExecutor forwards the signed permit to SandboxLedger. The ledger verifies the permit and stores the receipt in its own Durable Object. SandboxVerifier performs read-only lookup against that ledger.
- **One-use execution:** request state transitions are serialized; the permit is short-lived; duplicate destination application is idempotent by request ID.
- **Ambiguous outcome:** UNKNOWN is retained and is never automatically retried.
- **CI:** pushes to feat/sqra-* run type generation, TypeScript checks, Workers-runtime tests, and a non-deploy build.

## Scope and data labels

Only sandbox:ledger is registered and it is classified internal. The demo agent is explicitly scoped to public and internal. The current deployment policy does not register confidential or restricted destinations. A public-only test agent is explicitly denied access to the internal sandbox destination. Classification is destination-level for this sandbox; production connectors require resource/record-level labels and provider-specific enforcement before use.

read, write, send, delete, and transfer are simulated ledger operations only. No real email, GitHub mutation, permanent deletion, payment, transfer, production data access, or Cloudflare account mutation is implemented.

## Evidence guarantees and limits

The EvidenceVault uses a separate Durable Object and a SHA-256 hash chain. Verification detects changes to retained events. It does not prevent a Cloudflare account owner or deployment administrator from deleting or replacing the entire store. External WORM storage, separately administered accounts, signed checkpoints, and third-party timestamping are not implemented.

## Root authority boundary

The v0.3 P-256 verifier remains a cryptographic primitive. It is not yet pinned to an owner-controlled key registry, backed by a durable replay ledger, or enforced at every reserved-action boundary. Consequently no claim is made that root-only actions are currently protected end-to-end. The current sandbox operator approvals are named operator approvals, not root-level approvals.

## Architecture

See docs/sovereign-architecture-v0.4.md for the separation of central intelligence, governance, Policy Gate, Evidence Authority, FathiMind orchestration, specialist authorities, and the Agent Fabric.

## Remaining gates

1. Pin root public key in an owner-controlled trust store; implement enrollment, rotation, revocation, and owner-controlled recovery.
2. Add atomic, durable one-use root decision and nonce tracking.
3. Enforce root signatures at every reserved-action boundary.
4. Add independent external evidence anchoring and retention.
5. Add connector-specific provider-side verifiers and idempotency/reconciliation.
6. Add revocation propagation, classification coverage, policy drift, expiry, replay, concurrency, and bypass tests.
7. Complete threat modeling, rollback design, and staging verification.
8. Keep all deployment, merge, permission expansion, and irreversible actions outside autonomous execution until explicitly authorized.