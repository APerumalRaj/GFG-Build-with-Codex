# CrisisRoute scorecard · CR-05
28 December 2026 IST. Internal evidence-based assessment using the organizer's official weights. It is not an organizer-issued score or a forecast of prize placement.

## Frozen baseline

Revision b44715b2d44584b22babacea7dc56fc7e607e2a6 on main, owner-private deployed V4. Clean checkout returned by the source service. Fresh npm run check under Node 24.24.0, Chromium headless: 73 unit/integration cases, 28 browser workflows, exit 0. HTML SHA-256 6f22696da648c9b16f03b69b070021db8670755f30ea8eeb7e245bf9490229c9 exactly matches the previously saved V4 release. Verified prior private archive checksums and Git bundle, and GET/tick/GET readback of one dated paired forecast, no observations and no duplicate. This is a fresh software verification, not a new independent historical experiment.

Rubric verified at https://www.geeksforgeeks.org/build-with-codex-access-code on 28 December 2026 and from the two workshop screenshots named in the competition playbook. The official site specifies one month after the attended workshop; 4 January is the owner's target, exact eligibility date needs owner verification. The private evidence contains screen copies. Internal subdivisions follow the copied playbook.

| Category | Max | Baseline | Conditional target | Missing proof |
|---|---:|---:|---:|---|
| Lifecycle | 30 | 24 | 28 | Current model registry, systematic review, triggered CI and monitoring |
| Codex capabilities | 25 | 22 | 23 | Stronger issue-to-test-to-fix mapping, independent review and CI |
| Model and effort | 20 | 5 | 17 | Actual per-task model/effort capture, deliberate choices, resource scope |
| Working result | 15 | 13 | 14 | Field evidence, provenance, failure recovery, accessibility |
| Problem and originality | 10 | 7 | 9 | Authority feedback, comparison against existing practice and measured value |
| **Total** | **100** | **71** | **91** | Conditional on the above evidence, not earned |

### Lifecycle breakdown
| Criterion | Max | Award | Evidence and limitation | Confidence |
|---|---:|---:|---|---|
| Understand | 3 | 3 | docs/PLAN.md, FEASIBILITY.md, user selection, concrete allocation problem and constraints; no field interview | High for problem fit |
| Plan | 4 | 4 | docs/P3-PROTOCOL.md, FLOW-PROTOCOL.md, pre-score commits 2fe9ef6/5d6d7c7/e88c1f1 | High |
| Build | 4 | 4 | actual diffs, 25-commit verified bundle, matching clean artifact | High |
| Test | 5 | 4 | current 73+28, frozen historical summaries, no representative paired flood holdout | High for software |
| Review | 5 | 3 | trial failures and correction in FLOW-RESULTS, real UI and service readback; no independent expert or fresh systematic security review | Medium |
| Document | 3 | 2 | README, daily workflow, source credits; older plan stale, no live model registry/index | High |
| Ship | 3 | 3 | previous successful private deployment, current owner boundary and live log read, independently reproducible HTML | High |
| Automate | 3 | 1 | .github/workflows/ci.yml, active task and authorized writer, scheduled run and actual GitHub CI unobserved | Medium |

### Codex capability breakdown
| Criterion | Max | Award | Evidence and limitation | Confidence |
|---|---:|---:|---|---|
| Repository exploration | 4 | 4 | verified commits, plan and source audits, public data layers | High |
| Scoped edits | 5 | 4 | commits preserve earlier V1–V3, task-to-acceptance linkage incomplete | High |
| Terminal tests/debugging | 5 | 5 | real rerun, saved failed browser check, subsequent success | High |
| Review/security/model validation | 4 | 3 | retained misses and baseline comparisons, chronological splits, limited field review | High for evaluation |
| Browser/deployment | 4 | 4 | prior screenshots and current headless interaction tests, real service readback | High |
| Automation/docs/Git | 3 | 2 | history bundle, Git push and retry proof, scheduled task pending and CI not observed | High for history |

### Model and reasoning-effort breakdown
| Criterion | Max | Award | Evidence and limitation | Confidence |
|---|---:|---:|---|---|
| Actual model and effort | 6 | 0 | V4 S001 explicitly unavailable; no retroactive inference | High |
| Configuration fit | 5 | 1 | task scopes and rationale recorded, no actual selector evidence | Medium |
| Switching/consistency | 4 | 0 | no verified setting changes or contemporaneous consistent setting | High |
| Quality/resources | 3 | 2 | linked actual test durations and outcomes, tokens unknown | High |
| Honest evidence | 2 | 2 | private transcript marked partial, unknown declared | High |

### Working result
| Criterion | Max | Award | Evidence and limitation | Confidence |
|---|---:|---:|---|---|
| End-to-end | 5 | 5 | 28 browser workflows incl default exercise and export, runnable artifact and live log | High |
| Correctness/security | 4 | 3 | unit checks and conditional writes; field source provenance and persistence validation need work | High for tested scope |
| Reproducibility | 3 | 3 | clean build identical hash, dependencies locked | High |
| UX/accessibility | 3 | 2 | prior eight widths and current browser tests, manual keyboard coverage limited | High |

### Problem worth solving
| Criterion | Max | Award | Evidence and limitation | Confidence |
|---|---:|---:|---|---|
| User and need | 4 | 3 | district drill and documented manual workflow; no authority validation | Medium |
| Distinctive contribution | 3 | 2 | PLAN.md compares capacity allocation, V4 connects rain, water, access and shelter; no exhaustive originality proof | Medium |
| Measurable improvement | 2 | 1 | repeatable hypothetical comparisons; no observed reduction in flood harm | High for exercise |
| Practicality | 1 | 1 | one narrow pilot, offline release, human review | High |

## Eligibility and release verdict
V4 is suitable for owner review as a rehearsal. Contest submission is conditional. Public GitHub repository still requires explicit authorization, the reviewed evidence has incomplete model/effort coverage, the runnable artifact is verified, account/window and form details require owner confirmation. Never expose the forecast book in a public instance. Historical evidence: 2/6 exact GCC hotspots (equal to elevation-only), 0/2 qualifying gauge days (final), 58 level windows tied persistence and missed nine changes. AI remains shadow-only. No street-level accuracy percentage.

## Prioritized improvement plan
1. Capture actual provider-visible model and effort from future tasks, plus contemporaneous scope and check results. Highest marks available, but owner-controlled settings and prior telemetry cannot be reconstructed.
2. Fail closed on corrupt stored forecasts/labels, require a non-sensitive evidence reference for new field observations, fix date-boundary issue timestamps. Improve verified safety and auditability.
3. Build reproducible data/model integrity checks and a release manifest as actual CI steps, keep logs and regression checks. Public GitHub CI is still an eligibility dependency.
4. Review and document lineage, risk, architecture, decision chain and rollback. Retain failed checks.
5. Obtain independent wet/dry observations and authority feedback. Do not expand geographies or retune already consumed historical tests. The 95+ stretch is conditional on especially strong verified process and field proof.

## V4.1 candidate reassessment (CR-05A/B)

The new code preserves the numerical physical model, prior statistical weights and all historical holdout files. CR-05A and CR-05B address verifiable engineering and documentation gaps.

| Category | Max | V4 | V4.1 internal candidate | Evidence of delta |
|---|---:|---:|---:|---|
| Lifecycle | 30 | 24 | 27 | Review 3→4 (observed red/green checks and separate-pass integrity findings); document 2→3 (registry, data card, status, evaluation protocol); automate 1→2 (executable hash gate and repeatable local release proof). No triggered GitHub run or scheduled run claimed. |
| Codex capabilities | 25 | 22 | 24 | Scoped edits 4→5 (two bounded acceptance loops with failure retained); automation/docs/Git 2→3 (reproducible evidence tooling and disciplined source history). External expert review remains absent. |
| Model and effort | 20 | 5 | 6 | Actual configuration 0→1 for the current identified assistant family only. Exact effort, selector and older sessions remain unknown. No switch invented. |
| Working result | 15 | 13 | 13 | Book integrity, correction and timestamp safety improved; retain conservative existing marks since underlying field truth and real-world safety remain unverified. |
| Problem/originality | 10 | 7 | 8 | Distinctive contribution 2→3 for documented comparisons against flood forecasting, hydraulic models and shelter planning. No operational uniqueness or measured authority adoption claimed. |
| **Total** | **100** | **71** | **78** | Internal, evidence-linked estimate. |

Reassessment is not official judging and remains conditional on successful private deployment verification. Do not add points for intended tests or unobserved outcomes. The 91 target is still possible only if the gaps are closed with authentic evidence. A 95 stretch would require near-complete, genuinely documented lifecycle, model settings and demonstration quality. In particular the 20-point model/effort category cannot be recovered by inventing screenshots, or by adding statistical models to the product. Preserve settings for future genuine work. Do not use prior failed holdouts to obtain a more attractive accuracy number.

Next priorities: (1) authentic per-task model/effort selection records and public-safe GitHub submission readiness (owner approval), (2) observed hosted automation and real CI result, (3) independent stakeholder usability review and measured task completion, (4) new matched field observations and hydraulic validation under the prospective protocol. Given the 4 January target, prioritize the evidence that can actually be verified and complete the rehearsable demo. Never imply these actions have already occurred.

## V5 local release review · CR-07

28 December 2026 IST. Frozen implementation f8cb05db1d445d7fd0de5b284a0967586ce3c422. Internal review by the developer using the [organizer weights](https://www.geeksforgeeks.org/build-with-codex-access-code). No independent V5 judge or organizer result. The V4.1 subcriterion awards above are retained. The controlled comparison and source integrity work strengthen the evidence for those marks. They leave the main unmet criteria open.

| Category | Max | Current | Change vs V4.1 | Conditional | Evidence and confidence |
|---|---:|---:|---:|---:|---|
| Lifecycle | 30 | 27 | 0 | 28 | High for local plan, red/green sequence, UI correction, package and checks. Hosted CI and independent automation still unverified. |
| Codex capabilities | 25 | 24 | 0 | 24 | High for source review, pinned preprocessing, model reference, tests, browser and Git. Partial session coverage. |
| Model and effort | 20 | 6 | 0 | 14 | Low for configuration. Earlier model-family evidence only. No credit for assumed historic effort, owner preferences or switching. |
| Working result | 15 | 13 | 0 | 14 | High for 95 + 32, data reproduction and clean rebuild. Low for true hydraulic skill. |
| Problem and originality | 10 | 8 | 0 | 9 | Decision tradeoffs shown on identical inputs. No evidence of a real decision maker improving. |
| Total | 100 | 78 | 0 | 89 | Internal estimate with the same scoring convention. |

The conditional case requires new verified settings evidence, independent usability results and successful automation. It assumes less recovery of missing configuration proof than the old 91 target. It is neither a guarantee nor a ceiling. The earlier independent 69 applied to V4. There is no verified 90+ score.

**Ready for owner review. Hold submission.** Highest priorities before the target date are to confirm the personal deadline and publication rights, capture authentic model settings during remaining consequential work, verify a public-safe repository and hosted CI after authorization, complete an independent user trial, and obtain prospective sensor/field comparisons with a defensible baseline. Preserve genuine history, evidence pack, AGENTS.md and the runnable offline release. Keep the forecast service and private history out of the public package. No assumed result for any of these pending items.

## CR-08 · V5.1 owner review

28 December 2026 IST. Tested implementation da6e7d9. Rechecked the [published categories and required artifacts](https://www.geeksforgeeks.org/build-with-codex-access-code). This is a conservative developer assessment. Carry forward the previous subcriterion allocation without increasing any award for test quantity. No independent V5.1 judging took place.

| Category | Max | Internal | Change vs V5 | Conditional | Evidence and gap |
|---|---:|---:|---:|---:|---|
| Lifecycle | 30 | 27 | 0 | 28 | High confidence in protocol locks, documented rejection, regression and offline release. No observed hosted automation. |
| Codex capabilities | 25 | 24 | 0 | 24 | Strong sourcing, staged experiments, source inspection, verification, browser and Git evidence. Incomplete historical transcripts. |
| Model and effort | 20 | 6 | 0 | 14 | Low confidence beyond earlier family evidence. Exact selector and effort remain unknown. Flood-model trials earn no selector credit. |
| Working result | 15 | 13 | 0 | 14 | Strong local software verification. One area-level hazard miss, no validated road or school outcomes. |
| Problem value | 10 | 8 | 0 | 9 | Useful disagreement and warning checks. No measured authority trial or real reduction in harm. |
| Total | 100 | 78 | 0 | 89 | Conditional figures require new evidence. No verified score above 90. |

**Owner review ready. Hold contest submission.** Runnable release available. Evidence supplement and history are private. Public GitHub repository, release permission, eligibility and deadline confirmation remain unresolved. The personal target is 4 January 2027.

1. Check the submission window, public-safe history and redistribution rights before publication. Mandatory, high exposure risk, medium effort.
2. Capture actual selector and effort evidence during new consequential work, if visible. Highest point exposure, low effort and impossible to reconstruct reliably.
3. Run hosted checks and verify the scheduled process after authorization, with restricted services kept separate. High lifecycle value, medium effort.
4. Run an independent timed administrator review with the existing trial method and a fresh, separate protocol for V5.1. Measure misinterpretations and actions. High user value, scheduling risk.
5. Obtain matched independent route, warning and initial water observations, plus drainage measurements. Highest scientific value, high acquisition cost. Withhold claims if unavailable.

## CR-09 · V5.2 development review

**Owner review ready. Hold public submission.** Same internal estimate as CR-08. This is a developer self-assessment of application a9f76ff and its recorded tests. No external marks or new selector data. Conditional numbers are planning estimates only.

| Criterion | Max | Estimate | Change | Conditional | Evidence and remaining gap |
|---|---:|---:|---:|---:|---|
| Lifecycle | 30 | 27 | 0 | 28 | High local confidence. Two locks, chronology, rejected hypotheses and release checks. No verified hosted run |
| Codex capability use | 25 | 24 | 0 | 24 | Research, Git, data processing, UI and scripted browser tests. Incomplete original transcripts |
| Model and effort | 20 | 6 | 0 | 14 | Inherited family evidence. No exact observable model or effort for CR-09. Application learning earns no development-selector credit |
| Engineering | 15 | 13 | 0 | 14 | High software confidence, 124 + 19 tests and 41 workflows. Predictive miss rates preclude operational use |
| Problem value | 10 | 8 | 0 | 9 | Coverage cost and severe misses are visible. No timed end-user trial or independent field outcome |
| Total | 100 | 78 | 0 | 89 | No verified 90+ score |

Retain the five CR-08 release priorities. Verify eligibility, rights and public-safe history before any publication. Capture authentic future settings where observable. Obtain hosted checks, an independent administrator trial and paired wet/dry evidence. The 4 January 2027 target remains personal. No submission, visibility or live booking change was performed.

## CR-10 · Evidence review · 28 December 2026

**GO for offline owner review. NO-GO for public submission or operational deployment.** Developer estimates use the existing playbook. Application 6722c44. No independent adjudication. Evidence mapping is in INDEX.md.

| Category | Max | Prior | Current | Conditional | Evidence and remaining risk |
|---|---:|---:|---:|---:|---|
| Lifecycle | 30 | 27 | 27 | 28 | Frozen test, preserved failures and release verification. External trial and hosted runs pending |
| Codex capability | 25 | 24 | 24 | 24 | Local test, Git, historical analysis, UI debugging and screenshots. Partial transcript |
| Model and effort | 20 | 6 | 6 | 14 | Earlier evidence only. CR-10 exact selector and effort unavailable. No retrospective reconstruction |
| Engineering | 15 | 13 | 13 | 14 | 135 + 26 local tests and 46 browser workflows passed. No street validation |
| Problem and originality | 10 | 8 | 8 | 9 | Demonstrated capacity versus access in a matched rehearsal. No proven field benefit |
| Total | 100 | 78 | 78 | 89 | No verified competition score |

Priority order is authentic future settings capture, eligibility and public release clearance with hosted checks, independent timed duty-officer exercise, paired prospective wet/dry validation and verification of the autonomous forecast cycle. Settings capture is low cost and addresses the largest rubric gap. Publishing requires approval and careful review of private material. A timed exercise is feasible before the personal target if a reviewer is available. Storm observations and a complete verified cycle depend on outside events and cannot be promised. No score uplift is booked for feature count or attempted prediction.

## CR-11 · Internal review of V5.4

29 December 2026. Developer self-assessment against the current competition playbook. Baseline main 63bab53. Application 670922b. No independent score. Preserve the prior conservative estimate. No new marks for repeated runs, added screens or a single instrument.

| Category | Max | Prior | Current | Conditional | Evidence and risk |
|---|---:|---:|---:|---:|---|
| Lifecycle | 30 | 27 | 27 | 28 | Dated calibration, later periods, rejected methods, offline proofs. External reviewer and hosted run still missing |
| Codex capability | 25 | 24 | 24 | 24 | Source audit, scoped implementation, numerical and UI tests, release scripts. Transcript excerpts only |
| Model and effort | 20 | 6 | 6 | 14 | Inherited evidence. Precise CR-11 selector, effort and token use unavailable |
| Engineering | 15 | 13 | 13 | 14 | Predeclared comparisons, calculator verification, missing evidence and private preview. Limits in station data and field safety |
| Originality and value | 10 | 8 | 8 | 9 | One instrument met both screens. No validated benefit to an actual authority |
| Total | 100 | 78 | 78 | 89 | Conditional potential is a planning estimate only |

Ready for offline owner review. Public submission and operational deployment on hold. Prioritize genuine configuration evidence when available, eligibility and distribution clearance, public-safe source history and real hosted checks after authorization, an independent timed planning exercise, and prospective field observations with frozen forecasts. An incident or statistically adequate sample cannot be guaranteed before the 4 January target. The 90-point goal is unverified.

## CR-12 · V5.5 internal evidence review

29 December 2026 IST. Conservative carry-forward from V5.4. This is an internal estimate only. The newer checks strengthen existing evidence within the same categories. None closes the missing gates for a higher score.

| Category | Current / max | Evidence in this revision | Remaining proof |
|---|---:|---|---|
| Lifecycle | 27 / 30 | Frozen protocols, negative results retained, release checks, one real prospective issue | Completed pair, independent evaluation and hosted CI |
| Codex capability | 24 / 25 | Source retrieval, numerical work, tests, review, offline release | Complete visible record and live automation |
| Model and effort | 6 / 20 | Prior documented evidence only | Actual selector, effort and scoped usage unavailable for CR-12 |
| Engineering | 13 / 15 | Two parsers, 32 data identities, artifact checks and 55 browser workflows | No reliable detection of first rises |
| Originality and impact | 8 / 10 | Explicit false flags and measured street agreement checks | Independent local field evidence and measured decision benefit |
| Total | 78 / 100 | Prior conditional estimate 89 | No verified 90+ score |

Prioritize a timed independent planning trial and authentic session captures. Further experiments need verified checkpoint readings, release schedules and complete dated rainfall records. No additional marks for forecast volume, duplicated verification, simulated observations or unsupported impact.

## CR-13 · V5.6 private development review

29 December 2026 IST. Carry forward the prior internal assessment under the recorded competition weights. This review considers d9f2624 and the further comparison 1419eae. The existing detailed subcriteria and deductions still apply. This is a developer self-review. It does not update the independent V4 review of 69/100, assign organizer marks, or certify the aspirational target.

| Category | Internal / maximum | Evidence and confidence | Missing proof and priority |
|---|---:|---|---|
| Lifecycle | 27 / 30 | High for the frozen 6a661e1 protocol and observed local checks in CHECKS.md | Hosted CI, independent user review and mature prospective evidence |
| Codex capability | 24 / 25 | High for traceable commits, second calculation, browser correction and artifacts | Complete session coverage and observed online automation |
| Model and effort | 6 / 20 | Low, carry forward prior evidence only. No setting points added | Actual visible selector, reasoning effort, task-scoped usage and justified selection |
| Engineering | 13 / 15 | High for local software, limited for field use. Timing reversal retained | Verified gauge intervals, receipt times and street outcomes |
| Problem and originality | 8 / 10 | Medium for relevant decisions and traceable field data gaps | Timed comparison with independent planners |
| **Total** | **78 / 100** | **Prior conditional estimate 89/100** | **No verified 90+ score** |

The current model selector, reasoning effort, token usage and cost were unavailable. An earlier owner-reported preference does not identify the model used by this task. No switch was made. Actual future UI capture at task start would improve evidence. The adaptive rainfall method and earlier classifier are application algorithms and cannot establish any developer setting. Treat submission as blocked until release gates are reviewed.

## CR-14 · V5.7 · 29 December 2026 IST

Separate-pass self-review for the private candidate. Prior reference f2a4f65. Product and test revision 6a7b25e. See the release record for the exact packaged revision and outcomes. The [competition page](https://www.geeksforgeeks.org/build-with-codex-access-code) was checked this session. Category weights are organizer criteria. Subscores and potential are internal estimates. No points are added for test volume or model complexity.

| Subcriterion | Current / maximum | Verified evidence | Confidence and remaining work |
|---|---:|---|---|
| Understand | 3 / 3 | V56-RESULTS, V57-PROTOCOL, station and issue-time checks | High for the identified decision, user validation pending |
| Plan | 4 / 4 | 7ac93de before model and scores | High. Freeze new dates for any further model |
| Build | 4 / 4 | d7c7efe, 3de6f6c, cb040b9 and 6a7b25e | High. No simulation rewrite |
| Test | 4 / 5 | CHECKS, two NOAA formats and browser tests | High for software. Need unambiguous flood outcomes |
| Review | 4 / 5 | V57-REVIEW, correction of stale confirmations | Medium. Independent practitioner review outstanding |
| Document | 3 / 3 | README, source credits, model, data and trial notes | High. Keep older limitations visible |
| Ship | 3 / 3 | Prior verified offline release. V5.7 artifact evidence in release and clean logs | High for offline delivery only |
| Automate | 2 / 3 | Local hash and metric gates, scheduled path exists in prior work | Medium. Hosted CI and complete autonomous cycle unproven |
| Repository exploration | 4 / 4 | Prior release checks and current architecture inspection | High. No remote inspected this cycle |
| Scoped edits | 5 / 5 | Bounded CR-14 commits and retained tests | High. No new service route |
| Terminal and debugging | 5 / 5 | Failed type check and targeted corrections | High. Keep errors with passes |
| Security and model verification | 3 / 4 | Altered probability refusal, no field writes, reference calculation | Medium. No third-party audit |
| Browser and release | 4 / 4 | Local Playwright, phone screenshots, keyboard and export | High for offline Chromium. Other devices untested |
| Automation, documentation and Git | 3 / 3 | Source pins, review notes, evidence scripts and authentic history | High for local execution only |
| Developer model and effort identification | 1 / 6 | Earlier CR-05 family evidence only | Low. No verified current selector |
| Configuration fit | 1 / 5 | Task scope and prospective configuration rationale in session record | Low. Selection itself unknown |
| Switching or consistency | 0 / 4 | No observable change or deliberate choice | Low. Need actual setting evidence |
| Quality and resources | 2 / 3 | Task-scoped regression logs with durations | Medium. Usage and cost unavailable |
| Honest evidence | 2 / 2 | Partial visible exchange record, gaps explicit | High for disclosure. Coverage incomplete |
| Core end-to-end | 5 / 5 | Existing routing, shelter drill and browser export workflows | High for rehearsal |
| Reliability and security | 3 / 4 | Missing, disputed, stale, duplicate and late data checks | Medium. No authenticated field chain |
| Reproducibility | 3 / 3 | Locked manifests, numerical cross-check and local rebuild procedure | High for frozen inputs. Upstream archives may change |
| Usability | 2 / 3 | Eight widths, consent, clear timing and omissions | Medium. Needs direct assistive and human review |
| User need | 3 / 4 | District allocation and timed decision pilot | Medium. Need a real planning team |
| Distinctive contribution | 3 / 3 | ORIGINALITY and linked interventions, receipts and evidence checks | Medium. No claim of unique invention |
| Measurable benefit | 1 / 2 | Reproducible simulated gaps and two reported-code comparisons | Medium. No external decision benefit established |
| Practicality | 1 / 1 | Existing offline package and local-only anonymous exercise | High for a supervised drill |

| Category | V5.6 | V5.7 | Change |
|---|---:|---:|---:|
| Lifecycle | 27 | 27 | 0 |
| Capability | 24 | 24 | 0 |
| Model and effort | 6 | 6 | 0 |
| Engineering | 13 | 13 | 0 |
| Problem and originality | 8 | 8 | 0 |
| **Total** | **78** | **78** | **0** |

Remain at **78/100** internally. The earlier **89/100** conditional estimate assumes substantial verified progress and is not a competition result. No evidence for a verified score above 90. See RELEASE-READINESS for the five most important remaining actions.
