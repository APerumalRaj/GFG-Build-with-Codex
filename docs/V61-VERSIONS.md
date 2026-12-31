# V6.1 closure versions · CR-21

31 December 2026 IST · Release control only · Frozen Velachery exercise

**Nine checks remain.** The current [control file](evidence/closure61.json) has 16 equally weighted checks. Seven have dated local evidence. The early plan counted six. [D2](V61-CLOSURE.md) closed when the browser export confirmed the current exercise and the historical pilot was separated. The remaining 645 minutes are original planning estimates. External waits, fresh runs and corrective work can add time. The 4 January 2027 target is provisional.

C0 through C4 are ordered closure milestones within V6.1. They are neither published tags nor product versions. See the [evidence index](evidence/INDEX.md) for audit history. Commit 89a5034 is the local exercise reference. The latest reviewed commit, including subsequent controls, must be used for delivery. The seven preparation checks carry forward only with their scope and matching evidence. No local percentage certifies a GitHub run, field accuracy or a competition score.

| Milestone | Timing, IST | Dated preparation | Remaining proof, in order | Open effort |
|---|---|---|---|---|
| V6.1-C0 · baseline | 31 Dec | 6/6 · S3 R1 R2 R3 D1 H1 | Protect earlier selector limits, ambiguity checks, clean build, phone layout, demo script and recovery. Recheck when affected. | 0 |
| V6.1-C1 · clearance | 31 Dec | 1/3 · D2 | **S1** verify workshop, account, cutoff and form. **S2** resolve rights, credits and privacy for history and all distributed files. | 2 h |
| V6.1-C2 · delivery | 1 Jan | 0/3 | **R4** verify main equals the tested SHA. **H2** match hosted run, HTML and input hashes. **H3** verify stable versioned download signed out. | 3 h 15 min |
| V6.1-C3 · proof | 2 Jan | 0/2 | **D3** time a signed-out launch and walkthrough. **S4** check all eight stages, redact, review the form and freeze the approved pack digest. | 2 h 45 min |
| V6.1-C4 · decision | 3 Jan | 0/2 | **D4** independent read-only assessment with citations and no unresolved blockers. **H4** owner confirms exact hashes, backup, links, eligibility and decision in writing. | 2 h 45 min |

**Who can close a check.** The owner verifies S1, S2 and H4. A fresh reviewer handles D4. The owner and Codex prepare and verify the other records. A Git sync can be attempted separately under the existing source authorization. Credit R4 only after C1 and the earlier local evidence are current. A source push never publishes a runnable release or submits an entry by itself.

## Execute one change at a time

1. Read the exact candidate, plan digest, previous attempts and prerequisites. Write down the change, expected result, comparison and stop condition **before** editing. Work on the earliest open check with all prerequisites. Preserve successful and failed attempts in order.
2. Run the smallest relevant reproduction and inspect the output the user would actually receive. Always compare the planned result with the observed result. Save the time, source revision, comparison, result and proof reference privately. For manual tasks inspect the underlying evidence, including original URLs, times and signed decisions.
3. For changes to the candidate, use a clean checkout and the [full release instructions](V61-RESULTS.md#reproduce), including Python, the three unchanged replays and offline validation. On Node 24 with dependencies and Chromium installed, use the commands below. The existing hosted workflow calls the same full check.

~~~sh
npm run verify:closure
npm run check
node scripts/release-proof.mjs verification/release.json
~~~

The quick check verifies the gate structure, proof paths, inputs manifest identity and decision tests. The full command retains the existing data, replay, unit, build and browser chain. A fresh browser exercise compares 12 visible rows to their export, all three district numbers, two local increases, compound change, matches, unknowns, missed events, the hold and external HTTP requests. It also checks the written key. The full command compares HTML and input SHA-256 against the frozen values. Use the release proof and record for the same commit. An uncommitted working tree is diagnostic only.

Each invocation writes a separate result under the ignored verification directory with its run ID, time, mode, source state and outcome. A missing or interrupted run cannot count as a pass. Keep failures and rerun after correction. A plan-only success cannot stand in for a full check. Never change an expectation merely to turn a failing test green.

4. On a clean candidate, the owner can recheck a private tracker export. Supply the path outside this repository. The validator replays observations, checks the exact revision and plan digest and ignores claimed pass flags.

~~~sh
npm run verify:closure -- /path/outside/repo/progress.json
~~~

A structurally valid record may still have open checks. A mismatch remains open. A manual record documents what someone checked and cannot authenticate a person's decision, permissions or a remote server. Confirm real Git, Actions and release state independently. A successful automation run cannot change a manual decision.

5. Reopen affected checks before proceeding. A changed release invalidates R4 onward. A changed download needs H2 onward. A pack edit needs S4, D4 and H4. Preserve the previous file, create a new candidate for a changed SHA or plan, rerun affected gates and independently recheck all retained evidence. Failed checks block their dependents. Never move an existing tag, discard a remote change or overwrite a prior receipt.

## Distinct work after the freeze

These are proposals with their own entry conditions. They add no rows to the 16 closure checks. Version numbers below are planning placeholders only.

| Proposed version | Existing capability and remaining gap | Before accepting the change |
|---|---|---|
| V6.2 · field evidence | The dated book and eligibility filter exist. Obtain consented independent street observations and verify a real scheduled forecast-to-outcome cycle. | Pre-register issue times, labels and missingness. Verify fresh receipts, readback, deduplication, corrections and baseline comparison. Estimates and proxies stay separate. |
| V6.3 · local calibration | The simulator and shadow learner exist. Test surveyed drainage links, blockages, terrain, pond and outlet behavior, antecedent rainfall and measured water levels where available. | Verify provenance, units and issue-time availability. Run feature removal comparisons, mass checks and unseen storm tests against a frozen baseline. Keep any failing learner on hold. |
| V6.4 · planner trial | Demand, routes, intervention comparisons, supplies and shelters are simulated. Check population and commuters, building exposure, road closures, capacity and resource assumptions with independent users. | Run a consented timed comparison. Report errors, uncertainty, local harms and false negatives. Historical alternatives cannot prove what an authority should have done. |
| V7 discovery · replication | Other cities, arbitrary map ingestion and full GIS or live integration need new evidence. | Require a validated local pilot, rights, accountable operator and independent validation in each proposed area. |

A missing export never justifies guessed historical settings. Keep optional export review time-limited. Airport research is eligible for review no earlier than 1 January IST if suitable reports exist. It does not block closure. No automatic public warnings, dispatch, school or work closure decisions, model activation or private service operations.
