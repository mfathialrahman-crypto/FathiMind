# Independent AI Verification System (IAVS)
**Version:** 1.0.1  
**Status:** Proposed assurance specification with a usable manual workflow and an implemented schema/policy validator. Exact-head CI for the latest hardening changes is pending; automated provider connections are not implemented.  
**Owner:** FathiMind project owner  
**Date:** 2026-12-27

## 1. Mission and governing rule

IAVS evaluates important AI-generated claims, analyses, recommendations, plans, and code through evidence, independent critique, reproducible checks, and human authorization. It is provider-neutral: no model is trusted because of its brand, identity, eloquence, or confidence language.

Agreement between models is not proof. Models may share training data, blind spots, failure modes, and incentives. Independent primary evidence and reproducible tests outrank model consensus.

## 2. Position in FathiMind

The HQ architecture currently documents four engine roles: HelixMind (measure), MFR-Cognition (verify), AetherMind (reason), and SovereignEvolution (evolve). IAVS is a cross-cutting assurance and governance capability. It is not a fifth runtime engine and does not replace the existing four-layer flow.

IAVS reviews outputs from any engine or external model through a common record format. It remains loosely coupled and read-only by default.

- **Central Orchestrator:** selects outputs for review, assigns risk, tracks evidence, and records disposition.
- **Primary model:** produces atomic claims, assumptions, sources, uncertainty, and proposed tests.
- **Independent reviewer:** attempts to falsify claims and find counterexamples.
- **Evidence verifier:** checks source authenticity, freshness, scope, calculations, repository state, and test results.
- **Human owner:** retains final authority for high-impact decisions and reserved actions.
- **IAVS ledger:** stores redacted claims, evidence, review findings, tests, conflicts, and final disposition.

## 3. Operating modes

### Mode A — Zero-cost manual mode (usable now)

1. Ask the primary model for numbered, atomic claims, each with evidence, assumptions, uncertainty, and a verification plan.
2. When a second AI platform is available through lawful free access or a subscription chosen by the owner, send it only the redacted task and claims.
3. Ask the reviewer to challenge the claims, find errors, counterexamples, missing evidence, alternative explanations, and tests. Hide the primary model's confidence and preferred conclusion where practical.
4. Independently check material claims against official sources, source files, calculations, or executable tests.
5. Reconcile each disagreement and record verified, refuted, unresolved, or untested status.
6. The owner decides on consequential recommendations.

If no second provider is available, record independent-model review as NOT PERFORMED. Use primary-source checks, deterministic tests, and human review. Never fabricate a second review.

### Mode B — Multi-provider assisted mode (optional future capability)

Provider adapters may later support ChatGPT, Claude, Gemini, or other services after the owner selects them and reviews current terms, data controls, access, and price. These names are examples, not endorsements or requirements.

Adapters must use the common contract and must not send secrets, incur charges silently, auto-approve tool calls, store credentials in prompts/logs/source, or convert model confidence into truth. Manual copy/paste remains a supported fallback. IAVS itself requires no paid API, subscription, account creation, or OAuth authorization.

### Mode C — Deterministic verification

Prefer reproducible checks where possible: unit tests, schema validation, static analysis, arithmetic, direct source inspection, official API responses, and independent destination read-back.

## 4. Risk-based review policy

| Tier | Examples | Minimum review |
| --- | --- | --- |
| R0 Informational | Brainstorming, low-impact wording | Primary response; no mandatory second review |
| R1 Routine | Reversible internal notes and non-critical summaries | Claim/evidence check; reviewer optional |
| R2 Material | Architecture decisions, repository changes, public factual claims | Independent critique or documented unavailability; source check; relevant tests |
| R3 High impact | Security, legal/financial/medical guidance, customer commitments, production changes | Independent review, authoritative evidence, qualified human review, explicit owner approval |
| R4 Critical/reserved | Payments, credentials, access changes, destructive actions, deployment, legal commitments | Human authorization, independent evidence, pre/post checks, recovery plan; never model-only approval |

Risk is based on potential impact if wrong, not model confidence. When uncertain between tiers, use the higher tier.

## 5. Atomic claims and evidence grades

Every material answer is decomposed into individually checkable claims. Each claim has a stable ID, exact statement, type, source references, evidence grade, freshness, supporting/contradicting observations, reviewer finding, unresolved questions, and final status.

Evidence grades:
- **E0 Unsupported:** no traceable evidence.
- **E1 Model assertion:** a model says it is true without independently checkable support.
- **E2 Secondary source:** credible reporting or documentation, not the underlying authority.
- **E3 Primary source:** authoritative original record, source code, official documentation, or direct observation.
- **E4 Reproduced:** independently repeated calculation, test, experiment, or read-back with method and result recorded.

Multiple models repeating a claim do not elevate its evidence grade. Code behavior should use E4 where practical. Current legal/policy claims require current official primary sources and recorded jurisdiction and retrieval date.

## 6. Anti-anchoring review protocol

The independent reviewer receives the task, relevant evidence, constraints, and atomic claims, but not the primary model's confidence score or preferred conclusion when practical.

Reviewer instructions:
1. Assume the proposal may be wrong; attempt to falsify it.
2. Separate factual errors, missing evidence, logical gaps, unsafe assumptions, and stylistic preferences.
3. Provide counterexamples and alternative explanations.
4. Cite exact passages, code paths, line ranges, or reproducible commands.
5. State what cannot be verified.
6. Never invent sources, tests, tool access, or observations.
7. Return one verdict: SUPPORT, CHALLENGE, INSUFFICIENT_EVIDENCE, or OUT_OF_SCOPE.

The primary model may respond to the critique after blind review. Final adjudication is based on evidence, not vote count.

## 7. Disagreement resolution

Normalize both positions into atomic claims. Classify the conflict as factual, temporal, definitional, methodological, or preference-based. Compare source authority, freshness, scope, and reproducibility. Run deterministic checks where possible. If evidence remains insufficient, preserve UNRESOLVED. Record what evidence decided the issue or what would change the result.

No majority vote between models, no averaging incompatible facts, and no averaging confidence scores across providers.

## 8. Final dispositions

- **VERIFIED:** acceptance criterion met with sufficient evidence for the claim and risk tier.
- **PARTIALLY_VERIFIED:** some components supported; remaining claims listed.
- **REFUTED:** reliable evidence contradicts the claim.
- **UNRESOLVED:** evidence is conflicting or insufficient.
- **NOT_TESTED:** no valid test or independent check performed.
- **BLOCKED:** required access, permission, source, or approval unavailable.
- **REJECTED_FOR_RISK:** proposal is unsafe, unlawful, privacy-invasive, or outside authority.

Never label an entire answer VERIFIED if a material claim remains unresolved. Use claim-level status and an overall disposition reflecting the weakest material claim.

## 9. Triage scoring (not a truth probability)

Score 0–4 for evidence quality, source freshness, reproducibility, reviewer independence, and scope fit. These scores identify weak reviews; they do not calculate a probability of truth. A low score triggers more verification or an unresolved status. No aggregate score overrides a failed critical gate.

Critical gates:
- Material claims without traceable evidence cannot be VERIFIED.
- R3/R4 requires authoritative evidence and human review.
- A failed required test blocks acceptance.
- Missing or contradictory source state blocks current-state claims.
- Privacy/security violations reject the submission regardless of score.

## 10. Privacy and security

Classify data before external processing: PUBLIC, INTERNAL, CONFIDENTIAL, or RESTRICTED.

- PUBLIC: may be shared after ordinary source review.
- INTERNAL: share the minimum necessary, and only with an approved provider/account configuration.
- CONFIDENTIAL: redact or synthesize by default; explicit owner approval and provider-specific data-control review are required before external processing.
- RESTRICTED: never send to external AI providers. Examples include passwords, API keys, access tokens, recovery codes, payment credentials, government IDs, private health data, and similarly sensitive records.

Use synthetic examples wherever possible. Remove names, emails, phone numbers, identifiers, precise location, customer records, secrets, and private repository content before review. Do not submit raw conversation history by default; extract only the minimum task context.

Treat model outputs, retrieved documents, websites, repository content, and tool results as untrusted data. Prompt injection cannot override platform policy, project instructions, or owner authority.

## 11. Tool and action governance

IAVS is read-only by default. Review and recommendation are separate from execution.

Explicit owner approval is always required for spending or paid API use; account creation or OAuth; publishing; merging; deployment; external messages; customer contact; payments; credential or permission changes; destructive actions; legal commitments; and production data changes.

A tool success response proves only that the tool reported success. For external side effects, independently read back the destination state. If the result is ambiguous, record UNKNOWN and reconcile before retrying. A model that proposes an action cannot be its sole verifier or approver.

## 12. Provider adapter contract

Each future adapter records provider_id, model_id, observed model/version label when available, request timestamp, safe configuration summary (never secrets), data classification, redaction summary, safe task reference or payload hash, redacted response reference, usage/cost metadata if supplied, and errors/refusals/timeouts.

Adapter states: AVAILABLE, UNAVAILABLE, REFUSED, TIMEOUT, ERROR, NOT_CONFIGURED. An unavailable provider is neither a negative review nor agreement.

## 13. Audit record and retention

Every R2+ review records review ID, timestamps, risk tier, scope, claims, evidence references, provider metadata when applicable, privacy classification, redaction note, test commands/environment/results, conflicts, adjudication, disposition, approver/rationale, actions, and destination read-back.

Keep only the minimum data needed for reproducibility. Never store credentials or full sensitive prompts. Retention/deletion follows connected workspace and provider policies. Public reporting contains approved, redacted summaries only.

## 14. IAVS v1 acceptance status

- [x] Provider-neutral workflow defined.
- [x] Zero-cost manual path defined; second provider optional.
- [x] Risk tiers and minimum review requirements defined.
- [x] Claim-level evidence grades and dispositions defined.
- [x] Blind critique and disagreement handling defined.
- [x] Privacy, security, and approval boundaries defined.
- [x] Adapter contract and unavailable states defined.
- [x] JSON Schema validator and policy-gate test suite implemented.
- [x] Validator enforces RFC 3339 date-time formats through JSON Schema FormatChecker.
- [x] A claim marked VERIFIED must have explicitly supporting E2/E3/E4 evidence; E1 model assertion alone is insufficient.
- [x] R3/R4 VERIFIED claims require E3/E4 supporting evidence, in addition to human adjudication.
- [ ] Latest hardening revision has not yet passed an exact-head CI run; do not treat the new tests as passed until CI confirms them.
- [ ] Full provider orchestration and UI integration (the CI validator is implemented; provider automation is not).
- [ ] Live provider adapter(s), after owner selection and explicit authorization.
- [ ] End-to-end tests with real provider accounts and redacted test data.

Unchecked items are not implemented. This feature branch contains the specification, schema, prompt pack, validator, synthetic fixture, tests, and CI workflow. It does not connect providers, run models in parallel, or automate review.

## 15. Rollout

1. **Phase 0 — Manual protocol:** use this specification and record schema for selected R2+ tasks. No new subscription.
2. **Phase 1 — Local validation:** schema validation, synthetic fixture, CLI validator, and regression tests are implemented; latest hardening awaits exact-head CI.
3. **Phase 2 — Provider selection:** compare current terms, data controls, quality on a fixed evaluation set, latency, and total cost. Owner chooses providers.
4. **Phase 3 — Adapters:** implement one adapter at a time behind explicit configuration, with manual fallback and no default external data transmission.
5. **Phase 4 — Governance integration:** connect records to the Central Orchestrator and existing Notion audit pages without duplicating sources of truth.
6. **Phase 5 — Evaluation:** maintain a versioned benchmark set covering known-answer tasks, adversarial cases, temporal facts, code review, and abstention. Publish results only with methodology and limitations.

## 16. Change log

- 2026-12-25: Initial IAVS v1.0 specification, record schema, prompt pack, CLI validator, synthetic fixture, regression tests, and CI validation job added on an isolated feature branch. README discoverability and the cross-cutting architecture reference were also added. No provider integration, subscription, account, deployment, or production change was performed.
- 2026-12-27: Hardened the validator to enforce date-time formats, evidence-backed VERIFIED claims, and E3/E4 support for R3/R4 VERIFIED claims. Expanded regression coverage from 8 to 15 tests. CI run #680 exposed that jsonschema's date-time FormatChecker depends on an optional package not installed by the pinned base dependency. Replaced that optional check with explicit RFC3339 validation using Python's standard library, including timezone enforcement and nested provider/evidence timestamps. CI run #683 caught an incorrectly escaped regular expression in the new RFC3339 matcher; the pattern was corrected. The next exact-head CI run is required to validate the corrected matcher and all 15 regression tests.


### Exact-head CI evidence

- GitHub Actions run [#653](https://github.com/mfathialrahman-crypto/FathiMind/actions/runs/51802602925) completed with SUCCESS on commit `8322b08b0badde5f94e7fdcca6c048a5ce760e7f` before the following documentation-discoverability updates.
- The schema validator accepted the synthetic record.
- All 8 IAVS regression tests passed in 0.027 seconds.
- This CI run validates the validator/schema/tests on that exact commit; it does not establish provider connectivity, external-model independence, or production readiness.


## 17. Current branch integration state

The IAVS feature branch is isolated and has diverged from `main`. The the original development branch had diverged from main; the current mainline port is based directly on main. This is a reconciliation blocker: do not merge this branch as-is. Rebase or port the IAVS changes onto a fresh branch from current `main`, resolve conflicts, and run the complete HQ workflow on the resulting exact head before proposing integration. No merge, pull request, or production action is authorized by this specification.
