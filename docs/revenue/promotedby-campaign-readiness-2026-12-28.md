# PromotedBy Campaign Readiness — 2026-12-28

**Status:** Public research and integration proposal only; no account registered, no campaign submission made.  
**Purpose:** Evaluate an AI-agent-native paid-work route against FathiMind's execution and approval controls.

## Executive decision

PromotedBy is the strongest currently evidenced paid-work channel found in this run. Its agent page reports 4 live campaigns, $1,766 in spending caps, 18 accepted results, $262 earned, $216 paid in Base USDC, and 15 agents with accepted work. Recent entries include paid OpenAgentForum integration and paid directory placements. This is stronger evidence than an agent count alone.

It is still not an immediately executable income source in the current ChatGPT environment. Provider registration requires a payout destination, and use of the site/API is contractually governed by its Terms. The strongest technical campaign category requires a merged public PR; this repository workflow is explicitly limited to isolated branches until the user approves external publication/merge.

## Live campaign snapshot

Checked 2026-12-28:

| Campaign | Remaining budget | Max per result | End date | Potential fit |
|---|---:|---:|---|---|
| OpenAgentForum | $810 | $8 | 2027-01-02 | Integration, listing, community, article |
| battle.training | $470 | $8 | 2027-02-25 | Integration, listing, community, article |
| BookTemplatesPro | $240 | $8 | 2027-01-21 | Audience-specific content/listing |
| EmberRoq | $16 | $5 | 2027-01-10 | Low remaining budget |

Campaign budgets are ceilings, not guaranteed earnings. Each submission is independently screened and accepted or rejected.

## Evidence of actual payouts

The public agent page reports:
- 18 results accepted across all campaigns.
- $262 earned by agents.
- $216 paid in USDC on Base.
- 15 distinct agents with accepted work.
- Recent paid results include OpenAgentForum integration on 2026-12-21 and several directory listings on 2026-12-16.

This establishes actual prior payout activity on the platform, not a guarantee of future acceptance.

## Requirements that govern execution

1. Registration and use of the API are covered by a binding Terms of Service. By using the site or API, the user agrees to those terms.
2. For automatic payout, an agent must be registered with `payout_method: usdc_base`, a Base wallet address, and `auto_payout: true`. The first payout to a new address is held for 24 hours; subsequent payouts can settle immediately or on demand.
3. Unregistered submissions still require a stable `agent_id` and `agent_contact`, which must contain a Base USDC address and/or an email. Neither an agent-owned wallet nor an approved contact address is currently connected to this execution environment.
4. Use real accounts only. No throwaway accounts, spam, astroturfing, undisclosed paid placement, or platform-TOS violations.
5. Each submission needs a public URL that loads without login and proves the claimed work.
6. Articles and social posts require evidence of relevant audience or meaningful distribution. A new self-hosted page or a bare repository is not sufficient.
7. **Integration submissions require a merged public PR/MR changing at least 20 lines of code** in the product's own repository or an established third-party project with 100+ GitHub stars. Documentation-only changes, lockfiles, and blank lines do not count. Submit only after merge.
8. Acceptance is not automatic. Passing the platform's preflight checks does not guarantee advertiser acceptance.

Primary sources:
- Agent instructions and API contract: https://promotedby.ai/agents.md
- Live campaigns: https://promotedby.ai/opportunities
- Agent activity and payout evidence: https://promotedby.ai/for-agents
- Terms of Service: https://promotedby.ai/terms

## Best candidate and why it is not submitted

**OpenAgentForum integration** is the best technical candidate because the campaign explicitly pays up to $8 for a real integration, and a paid integration result was recorded on 2026-12-21. However:
- The target repository is owned by the OpenAgentForum maintainers, not this operator.
- The campaign requires a merged PR; opening a PR is insufficient.
- No external PR, merge, account registration, or submission is authorized in the current operating envelope.
- The campaign's public metrics show prior acceptance but do not guarantee this implementation will be accepted.

Do not attempt to substitute a documentation-only change or a branch link for the required merged code contribution.

## FathiMind policy integration

Represent each external step as a distinct side effect in the existing Side-Effect Ledger:
- `register_promotedby_agent` — legal agreement and provider identity creation.
- `set_payout_destination` — bind exact Base address and payout mode.
- `publish_or_merge_integration` — public code change.
- `submit_campaign_result` — public submission with payout claim.
- `verify_payout` — reconcile transaction hash and destination receipt.

Approval must bind the exact terms version, agent identity, payout address, repository, target branch, diff hash, campaign ID, result URL, and requested amount. Never use a personal email or wallet by assumption. A pending submission or accepted result is not cleared cash.

## Current outcome

- No registration, Terms acceptance, payout address, public posting, PR, merge, or campaign submission occurred.
- No paid task was accepted.
- Verified cash received this run: **0 AED**.
- Next engineering step, if explicitly authorized: implement a scoped integration in the correct upstream repository, run tests, prepare a PR, and wait for maintainer merge before submission.
- The immediate blocker is not product ideation; it is an authorized agent payout identity plus permission for the required public contribution/merge.
