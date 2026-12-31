# CrisisRoute · judge navigation and evidence guide

**V6.1 · 31 December 2026 IST.** Read [the evidence integrity review](../V61-RESULTS.md). Start with [the offline build](../../README.md). In Simulation, run the V5.9 paired intervention stress test to see who may be worse off when an aggregate improves. In Validation, run the V6.0 synthetic example, check the 15 unknown outcomes and inspect the held comparison. Both examples demonstrate safeguards. Neither measures actual flood response. See [CR-17 findings](../V59-RESULTS.md), [CR-18 findings](../V60-RESULTS.md), [checks](CHECKS.md) and [the push runs](https://github.com/APerumalRaj/GFG-Build-with-Codex/actions/workflows/ci.yml). Verify the commit displayed on each run before relying on its artifacts.

### Earlier repository synchronization

30 December 2026 IST. Scope: V5.8 through CR-15, plus public repository reconciliation. No new forecast model or product features in the synchronization milestone. This is a self-assessment, not an organizer score, and is not the private Codex Evidence Pack.

## Organizer requirements

The [GeeksforGeeks / OpenAI challenge page](https://www.geeksforgeeks.org/build-with-codex-access-code/) was rechecked on 30 December 2026. It lists a public GitHub repository with real commit history and AGENTS.md, a separate Codex Evidence Pack documenting stages/models, and a live URL or runnable release. Its deadline is one month after the participant's workshop. The owner target is 4 January 2027, subject to the actual eligible workshop date. The published rubric maximums are 30, 25, 20, 15 and 10.

## Start here

- [README](../../README.md) — purpose, offline quick start, warnings, demo and source links.
- [AGENTS](../../AGENTS.md) and [competition playbook](../../CODEX_COMPETITION_PLAYBOOK.md) — operating and evaluation contract.
- [History cross-reference](GIT-HISTORY.md) — original 98 development revisions mapped to public-safe reconstructed commits; prior evidence may cite original hashes.
- [Status](../STATUS.md), [full evidence index](INDEX.md), [check results](CHECKS.md), [release readiness](RELEASE-READINESS.md) and [internal rubric](SCORECARD.md) — actual findings and unresolved requirements.
- [V5.8 results](../V58-RESULTS.md), [protocol](../V58-PROTOCOL.md) and [review](../V58-REVIEW.md) — previous rainfall study, failures, replication; earlier version reports remain independently readable.
- [Model registry](../MODEL-REGISTRY.md), [data card](../DATA-CARD.md), [data credits](../../data/flow/SOURCES.md) and [originality comparison](../ORIGINALITY.md).

## Eight lifecycle stages

| Stage | Evidence of activity | What remains limited |
|---|---|---|
| Understand | PLAN.md, FEASIBILITY.md, originality and data notes | Actual authority interviews absent |
| Plan | P3-PROTOCOL.md, FLOW-PROTOCOL.md, V5 through V61 protocol files and ordered Git history | Hypothetical scenarios and provisional measurements |
| Build | src/, scripts/, tests/, all reconstructed revisions and original messages | Owner-specific hosting configuration withheld |
| Test | VERIFY.md, CHECKS.md, locked data and replay checks, V51–V61 results, release61.spec.ts | Street-level prediction accuracy unknown |
| Review | Model registry, failed holdouts, V58-REVIEW.md, scorecard | No independent domain reviewer; self-review identified |
| Document | README, architecture/data/model cards, source credits, index, trial protocol | Raw source archives and personal data excluded |
| Ship | Reproducible offline HTML from the root source; offline validator and signed-out local checks in [release notes](../V61-CLOSURE.md) | Private site and logs excluded; see sync record for actual public verification |
| Automate | .github/workflows/ci.yml, verify:data/history/accuracy, offline validator and forecast fixture tests | [Hosted V6.0 CI succeeded](https://github.com/APerumalRaj/GFG-Build-with-Codex/actions/runs/52700095198). Autonomous field collection remains unverified |

## Earlier V5.8 rubric position and evidence

| Category | Max | V5.8 internal estimate | Evidence and limitation |
|---|---:|---:|---|
| Lifecycle coverage | 30 | 27 | Stage table, index, dated plan/test/review commits |
| Codex capability use | 25 | 24 | Repository edits, terminal, failed tests, review, validation and documentation evidence; private transcripts remain separate |
| Developer model and reasoning effort | 20 | 6 | Existing records and documented gaps only; actual settings remain incomplete. Runtime flood research models do not count here |
| Engineering craft | 15 | 13 | Earlier verified 330 software checks, reproduction and map/safety fixes; current sync results recorded separately |
| Problem and originality | 10 | 8 | Counterfactual planning and decision comparisons, with no real-world impact validation |
| Total | 100 | 78 | Conservative internal estimate, not a competition mark. Prior conditional potential 89 remains unverified |

Do not infer a higher score from a commit count or public repository alone. The private reviewed submission pack is separate and must contain only authentic, consented evidence. The remaining gaps include model/effort capture, an actual human paired planning trial, gauge timing and street truth, source-rights review and eligibility.

## Two-minute walkthrough

V6.1 as drawn · 2,846 → 2,752 → 2,372 · 474 fewer unmatched requests

Use a fresh copy of the offline HTML. The separate [timed pilot](../REVIEWER-TRIAL.md) has a frozen V4.1 worksheet. Only the default Simulation view is used here.

1. **0–20 seconds.** Open the offline app. Keep the exercise warning visible. Ask whether clearing drains and pumping reduces the shelter gap in every neighbourhood.
2. **20–60 seconds.** In Simulation, keep the as-drawn network, 120 mm over six hours and H+3. Run the paired stress test. Unmatched requests change from 2,846 to 2,752 with clearing and 2,372 with clearing plus pumping. The district gap falls by 474 while Baby Nagar and AGS Colony have more unmatched requests. Under compound stress, clearing alone increases the district gap by 191. These are [simulated cases](../V59-RESULTS.md). Use **Export stress comparison** to check the exact assumptions and local changes. **Field check order** reflects the controls currently applied.
3. **60–90 seconds.** Select Validation → Run synthetic example → Inspect all matches. Of 32 planned checks, 17 match and 15 remain unknown. Two episodes qualify. Both models miss three wet checks. No advantage is established.
4. **90–110 seconds.** Show the [duplicate evidence regression](../../tests/eligibility61.test.ts). Six of eight synthetic reports qualify. Inspect the [before and after checks](../V61-RESULTS.md). The learner remains experimental.
5. **110–120 seconds.** Show the plan, commit and matching verification receipt. If hosted CI is unavailable for that commit, say so. Explain the need for verified field reports and independent planner trials. No emergency routing or dispatch is supported.

### Actual run excerpts

[Historical check outputs](check-runs/HISTORICAL-EXCERPTS.md) and [30 December complete regression excerpts](check-runs/CR16-LOCAL.md) provide actual preserved result lines. Local validation does not establish hosted CI status. View [GitHub Actions](https://github.com/APerumalRaj/GFG-Build-with-Codex/actions) for the actual remote run.
