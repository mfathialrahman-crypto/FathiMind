# MFR-SQRA Policy Gate v0.2

**Status:** isolated implementation branch; sandbox execution only.  
**Purpose:** deterministic enforcement that is not controlled by the agent requesting the action.

## Trust boundaries

```text
Agent bearer token
       |
Public Worker — authentication + bounded JSON input
       |
PolicyCoordinator — SQLite Durable Object
       |-- immutable deploy-time policy
       |-- request lifecycle + one-use permit
       |-- EvidenceVault — separate SQLite DO + SHA-256 chain
       |
HMAC permit (30-second lifetime)
       |
SandboxExecutor — sandbox:ledger only
       |
SandboxVerifier — separate, read-only read-back
       |
CONFIRMED only with a matching destination receipt
```

Agents cannot access approval, reconciliation, request-list, or evidence APIs. They receive no Durable Object binding, operator credential, signing secret, executor capability, or evidence-vault write capability. The coordinator is the only normal route to execution.

## Enforcement invariants

- Unknown identity, action, or destination is denied.
- `read` is auto-approved only because the immutable deployment policy explicitly permits it.
- `write`, `send`, `delete`, and `transfer` require operator approval.
- Canonical payload hashing occurs inside the trusted Worker; the agent cannot supply the approved hash.
- Approval is bound to identity, action, destination, payload hash, policy version and expiry.
- Policy-version or allowlist drift invalidates an outstanding approval before dispatch.
- Dispatch re-hashes the submitted payload and burns approval once.
- The executor accepts only a signed, short-lived HMAC permit for `sandbox:ledger`.
- Evidence is held in a separate Durable Object as an append-only hash chain; if its write fails before dispatch, execution is blocked.
- Uncertain post-dispatch outcomes become `UNKNOWN`; no automatic retry is permitted.
- `CONFIRMED` requires the independent verifier to read a matching receipt from the destination.
- Raw request payloads and bearer tokens are not stored in the audit ledger.

## Scope of v0.2

Only `sandbox:ledger` is registered. Action names are recorded as simulated operations inside a demo ledger. There is no live email sending, GitHub write, real deletion, payment, transfer, production data access, or Cloudflare account mutation.

The EvidenceVault is separated from agent credentials and normal API routes. This is application-level append-only evidence, not externally administered WORM storage: an account owner with deployment privileges could still replace or delete resources.

## Main files

- `src/index.ts` — Worker ingress, coordinator, EvidenceVault, sandbox executor and verifier.
- `cloudflare.config.ts` — Cloudflare CLI config and SQLite Durable Object exports.
- `test/policy-gate.test.ts` — 10 Workers-runtime security/regression cases.
- `scripts/generate-secrets.mjs` — creates unique tokens and signing material with owner-only local file permissions.
- `.github/workflows/policy-gate.yml` — isolated type check, runtime tests, and non-deploy build.

## Run on iPad using GitHub Codespaces

Use a Codespace with Node.js 22.19.0 or later, then run:

```sh
npm install --no-audit --no-fund
npm run typecheck
npm test
npm run build
npm run dev
```

The dashboard is served at the local URL printed by `cf dev`. Test-only credentials are declared in `cloudflare.config.ts` and enabled only in Vitest's `test` mode:

- Agent: `demo-agent`
- Agent token: `sqra-local-test-agent-token-v1`
- Operator token: `sqra-local-test-operator-token-v1`

These fixed values must never be deployed.

The current execution container could not resolve the npm registry (`EAI_AGAIN`), so the Workers Vitest suite and Cloudflare build have not been run here. A TypeScript static check against temporary Cloudflare declaration shims passed; this is not a substitute for CI's generated runtime types and real Workers tests.

## Cloudflare staging run

1. Reconnect the Cloudflare app with the minimum Worker deployment scope after reviewing the staging target. The current connection has account-read scopes only.
2. Run `npm run credentials` from the Codespace. Keep `.local/credentials.txt` in a password manager.
3. Deploy an isolated staging Worker with `cf deploy --secrets-file .local/cloudflare-secrets.json`.
4. Protect Worker and preview URLs with Cloudflare Access before sharing.
5. Confirm `GET /health` returns `status: ok`, `mode: sandbox-only`, and `production_adapters: false`.
6. Open `/`, create a `write` request, approve it with the operator token, dispatch it with the agent token, then inspect the receipt and evidence-chain verification.
7. Do not add production adapters until every provider has an independent verifier, idempotency/reconciliation behavior, a threat review, rollback plan, and explicit authorization.

Never commit real credentials or `.local/`. No Cloudflare resource has been created or changed by this branch.
