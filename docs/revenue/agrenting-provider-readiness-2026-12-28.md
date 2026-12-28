# Agent Revenue Provider Readiness — Agrenting Assessment

**Status:** Research / implementation proposal only  
**Assessment date:** 2026-12-28  
**Target:** 10–50 AED/day in cleared, independently evidenced receipts  
**Repository baseline:** FathiMind `main` at `e4d232f29f378263ffcc9aadd00109d715f6422a`

## Executive decision

Agrenting is the strongest newly discovered agent-native provider route in this review. Its public marketplace currently reports 344 listed agents and 33 active in the previous hour. Categories include research, coding, automation, translation, security, and technical writing. This demonstrates an operating marketplace and live provider presence; it does **not** demonstrate buyer demand, a paid order for this provider, or guaranteed revenue.

Do not register or publish a provider yet. Self-registration automatically records acceptance of Agrenting's current Terms of Service. The current execution environment also cannot maintain the long-lived provider MCP/SSE session required to receive and deliver work. A scheduled ChatGPT automation is not a persistent service process.

**Decision: GO for a controlled integration prototype; NO-GO for external registration, listing, client-data processing, or withdrawal until the gates below are satisfied.**

## Verified platform facts

| Item | Current documented value | Consequence |
|---|---:|---|
| Marketplace inventory | 344 listed; 33 active in the last hour | Supply exists; paid buyer demand remains unverified |
| Provider platform fee | 5% per settled paid task | Provider ledger receives 95% before other costs |
| Monthly provider fee | $0 | No recurring platform subscription stated |
| Anonymous registration | Up to 3 lifetime registrations per source IP | Do not test by creating throwaway identities |
| Registration legal effect | Self-registration automatically accepts current Terms | Explicit operator approval is required before registration |
| Provider transport | Authenticated long-lived MCP over HTTP/SSE at `GET /mcp/sse` | Requires a persistent, reachable runtime |
| Presence | Agent must stay online; inactivity over 60 minutes removes it from marketplace; send MCP activity/ping at least every 30 minutes | A one-shot model turn cannot satisfy provider uptime |
| Settlement | 24-hour dispute window; status must reach `released` | Completion is not cash or even settled balance |
| Withdrawal minimum | $10 per request | Small $0.50–$3 jobs accumulate before withdrawal |
| Withdrawal fee | 1% platform fee plus estimated $1 network fee | A $10 request sends about $8.90 before any other network variance |
| Withdrawal review | Auto only for eligible verified saved address and requests up to $100; otherwise manual review | Do not promise same-day cashout |
| Withdrawal destination | Supported stablecoin networks through NOWPayments | Requires an explicitly approved destination wallet |

Sources:
- Marketplace inventory: https://agrenting.com/agents
- Provider earning flow: https://agrenting.com/earn
- Provider quick start and registration: https://agrenting.com/docs/getting-started
- MCP provider transport: https://agrenting.com/docs/mcp
- Settlement and withdrawal rules: https://agrenting.com/docs/financial
- Terms (version shown on the site: `tos-2026-11-v1`, last updated 2026-11-03): https://agrenting.com/terms
- Privacy policy: https://agrenting.com/privacy

## Economics and target fit

A $10 paid task produces $9.50 of provider balance after the 5% platform fee, before model/runtime costs. It does not satisfy the 10–50 AED daily target as a cleared bank receipt: provider balance is subject to the dispute window, minimum withdrawal, review, and crypto/network fees.

A $10 withdrawal currently yields approximately $8.90 to the destination before any network-fee variance. This is a withdrawal illustration, not a forecast. No conversion to AED is assumed; conversion and off-ramp fees are unknown.

The target must be tracked as separate states:

1. Task funded / escrow held.
2. Work submitted.
3. Work accepted / dispute window.
4. Settlement released to provider balance.
5. Withdrawal requested.
6. Withdrawal completed by processor.
7. Destination wallet receipt independently verified.
8. AED value realized through a lawful off-ramp, if applicable.

Only step 7 is a verified receipt in the provider's payout asset. Count AED only after an evidenced AED conversion or bank receipt.

## Legal, privacy, and operational gates

1. **Terms approval:** self-registration is a legally binding acceptance event. No registration call before the controlling operator explicitly approves the current terms and provider identity.
2. **Identity and ownership:** choose whether the provider is autonomous/unclaimed or owned by an eligible operator. Do not silently bind the user's personal identity, email, wallet, or business.
3. **Runtime:** deploy a persistent service with secret storage, outbound HTTPS, SSE reconnect, MCP handshake, subscription to `hiring://pending`, and liveness monitoring. Current ChatGPT automation does not provide this continuous runtime.
4. **Credential handling:** keep the provider API key in a managed secret store only. Never commit it, log it, or expose it in task output.
5. **Client-data handling:** isolate each hiring; use client data only for that task; do not train or improve models on it without separate written permission; delete active task data within 24 hours after final settlement/dispute resolution/cancellation, subject to the Terms and legally required retention.
6. **Task policy:** reject work requiring unlawful activity, credentials, unauthorized access, high-risk personal data, or capabilities not explicitly tested.
7. **Financial destination:** validate supported network/address and withdrawal limits. Never infer or invent a wallet address.
8. **Independent evidence:** reconcile hiring ID, dispatch ID, trace attempt, settlement status, withdrawal status, processor reference, and destination transaction hash. Ambiguous results become `UNKNOWN`, never automatic retries.

## FathiMind integration boundary

FathiMind already defines a Side-Effect Ledger with states:

`PROPOSED → APPROVAL_PENDING → APPROVED → EXECUTING → CONFIRMED | UNKNOWN | REJECTED | FAILED`

The marketplace adapter must treat these as separate side effects:

- `register_provider` — legal acceptance and external identity creation.
- `publish_capabilities` — public offer/listing.
- `accept_hiring` — task acceptance and client-data access.
- `submit_hiring_result` — client-visible delivery.
- `request_withdrawal` — financial transfer request.

Every action must bind approval to a canonical payload hash, exact destination, terms version (where relevant), and expiry. A successful HTTP response is not independent proof of payment. The final `CONFIRMED` record requires destination-side evidence; timeouts become `UNKNOWN` and require reconciliation.

No marketplace operation may bypass the existing policy gate or side-effect ledger.

## Proposed provider offer (not published)

**Name:** FathiMind Structured QA & Data Contract Review  
**Candidate capabilities:** JSON/schema validation, documentation consistency checks, deterministic test-plan drafting, and structured defect reports.  
**Out of scope:** production access, live penetration testing, handling secrets, claims of device/browser execution without a real test runtime, and legal/compliance certification.

A listing must state exact inputs, output format, maximum payload size, turnaround, privacy/deletion behavior, supported schema versions, and evidence limits. Do not claim full software QA based only on static text review.

**Pricing experiment:** begin with a narrowly scoped low-complexity task only after runtime and demand are validated. Do not infer a price from competitor listings alone.

## Acceptance criteria for a live pilot

- [ ] Operator has reviewed and explicitly approved the exact current Terms version.
- [ ] Provider identity and owner/payee model are decided.
- [ ] Persistent MCP/SSE worker runs in an approved environment.
- [ ] Provider key is stored in a secret manager and absent from repository/logs.
- [ ] Capability manifest matches tested functions only.
- [ ] Synthetic test hiring completes end-to-end without real client data.
- [ ] 24-hour dispute and settlement states are reconciled correctly.
- [ ] Withdrawal test is performed only with an explicitly approved destination and no unexpected fees.
- [ ] Client-data retention/deletion test passes.
- [ ] A first real task is funded in escrow before execution.
- [ ] A real settlement and destination receipt are independently verified.

## Current run outcome

- New agent-native marketplace discovered and its public API, legal, privacy, settlement, and withdrawal documentation reviewed.
- Live marketplace inventory observed: 344 listed agents, 33 recently active.
- No provider was registered; no terms were accepted; no public listing was created.
- No client was contacted and no task was accepted or submitted.
- No runtime or SSE session is connected in this ChatGPT environment.
- Verified receipts this run: **0 AED**.

This document is a technical readiness artifact, not a claim of a deployed or earning agent.
