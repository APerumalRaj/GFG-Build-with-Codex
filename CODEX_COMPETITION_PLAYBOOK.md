# CrisisRoute — Build with Codex competition operating contract
**Version:** 1.0 | **As-of:** 28 December 2026 IST | **Owner's target submission:** 4 January 2027 (confirm actual eligibility deadline)
**Purpose:** Guide every Codex development session, release decision and independent judging review for the single original solo CrisisRoute entry.

## 0. Install and use this contract first

Save this file at the repository root as `CODEX_COMPETITION_PLAYBOOK.md`. Preserve the existing `AGENTS.md` and its privacy, evidence and approval rules. Append the following section once (do not replace the existing instructions):

> ## Competition operating contract
> Before any project task, read CODEX_COMPETITION_PLAYBOOK.md, the latest project status/plan, relevant source and tests, and the last verified evidence index. Follow its preflight, validation, evidence and evaluation gates. If the task is evaluation-only, perform a read-only audit and do not edit the product. Do not proceed on the basis of memory alone. Preserve private evidence rules; do not change repository visibility or submit without owner approval.

Start a new Codex session with the following bootstrap prompt, or use it in the current development conversation:

> Read the root AGENTS.md and CODEX_COMPETITION_PLAYBOOK.md before doing anything else. Merge these instructions with the existing project workflow without undoing working code. Inspect the current repository, latest revision, decision/model registry, test commands, deployment status and existing evidence pack. Produce a baseline scorecard using the official 30/25/20/15/10 rubric, with an evidence pointer for every mark. Prioritize the highest recoverable verified marks and the most important real-world risks, then implement the approved next milestone in small tested iterations. Save public-safe evidence and current status as specified; return a private session supplement for anything that cannot safely be saved. Never fabricate a test, metric, model choice, timestamp, thread ID or approval. Do not publish or submit the competition entry without my explicit request.

If attachments alone are available, explicitly read this file at the start of each task; if the repository is inaccessible, report that limitation. A fresh session and repo-root instructions are preferable to relying on chat memory. If conflicting requirements exist, preserve the owner's latest explicit decisions and flag the conflict.

## 1. Mission and non-negotiables

Build a meaningful, scientifically defensible district flood-response decision-support prototype for rehearsal, not an authority that independently orders emergency movement. The winning standard is an excellent real system plus evidence of an excellent Codex-assisted engineering process. Aim for 90+ verified rubric marks; 95+ is a stretch goal, not a promise or score already earned.

- Keep the original CrisisRoute problem, existing functioning implementation and prior decisions; no unnecessary stack migration or restart.
- Fit scope and costs to the remaining competition time. Prefer one strong, complete pilot with reproducible inputs over shallow city or feature expansion.
- Never copy competitor code, artwork, narratives or private evidence. Competitor scoring is a benchmark for quality, not a source of implementation.
- Do not inflate commit counts, test totals, feature counts, token use or model diversity. One meaningful, tested change is better than many cosmetic commits.
- Separate measured historical observations, upstream forecasts, model estimates, derived quantities, assumptions, synthetic scenarios and unverified outcomes in data, UI, documentation and exports.
- No real alerts, emergency routing recommendations, resource dispatch, financial commitments, public release, account access changes or competition submission without appropriate explicit authorization. No credentials, private customer/employer data, precise vulnerable-household locations, private transcripts or hidden reasoning in public Git.
- Never claim validated street-level prediction, safe passage, lives saved or operational readiness without real evidence. Maintain visible rehearsal-only limits and degraded-mode warnings. Human authorities retain decision authority.

## 2. Official judging weights and competitive target

The rubric was transcribed from the competition workshop screenshots in the WhatsApp export (IMG-20261207-WA0003.jpg and IMG-20261212-WA0009.jpg). The official public event page confirms top-three prizes but does not reproduce these weights. Verify against any subsequent organizer update. Detailed submarks below are our internal evaluation method, not an additional official rubric.

| Official category | Max | Internal release target | Stretch target |
|---|---:|---:|---:|
| Lifecycle Coverage and Depth | 30 | 28 | 29 |
| Codex Capability Use and Fit | 25 | 23 | 24 |
| Model and Reasoning-Effort Discipline | 20 | 17 | 19 |
| Working Result and Engineering Craft | 15 | 14 | 15 |
| Problem Worth Solving and Originality | 10 | 9 | 9 |
| Total | 100 | 91 | 96 |

75 marks are process-related. Do not spend the whole deadline on extra modeling or UI while leaving process evidence incomplete. The competitive review established that the strongest reviewed projects documented planning before coding, test-first changes, actual CI history, browser acceptance, deployment troubleshooting and model selections. Some very ambitious projects had failed CI or missing AGENTS/evidence. Match or exceed those practices, with deeper independent scientific evaluation.

Eligibility gate (not bonus marks): verify public repo with genuine commit history and AGENTS.md; reviewed Codex Evidence Pack covering stages and models; live URL or runnable release; owner confirms contest window, identity/account alignment, solo work and submission format. Do not treat private preview as a public submission. Do not assume a deadline extension.

## 3. First action on each task — preflight

1. Read AGENTS.md, this contract, current plan/status, architecture and relevant code/tests. Discover existing files and commands; do not invent paths or overwrite prior evidence. Identify HEAD/branch, dirty files, last stable tag or artifact hash, current deployment and whether the workspace is authorized to commit/push.
2. Read the latest model/evaluation registry, data lineage, known limitations, evidence index and open risks. Reconcile stale documentation with observed repository state. Mark anything inaccessible as unavailable.
3. Classify the task: discovery, implementation, model experiment, documentation, deployment, evaluation-only, or release preparation. Identify which rubric subcriteria can genuinely gain marks; record baseline score, risks, deliverable and acceptance checks.
4. Choose appropriate available model/effort for the task (section 6). Record visible selection and source at the time; if you cannot select it, recommend a setting for the owner and continue with the actual configuration.
5. For meaningful changes, establish a short plan and acceptance criteria before coding. For evaluation-only tasks, freeze the revision, inspect evidence read-only and report scores/gaps; do not modify source to improve the score while judging.
6. Protect unrelated edits. If a destructive, costly, public, privacy-sensitive or safety-sensitive decision is necessary, pause for owner authorization. Otherwise execute scoped approved work.

For a quick task, a concise preflight and one focused test are enough; do not manufacture an eight-stage ritual for trivial changes. For larger milestones, plan and run full gates.

## 4. Close the eight lifecycle stages with real evidence (30 marks)

| Stage | Internal max | Required verifiable artifact or outcome |
|---|---:|---|
| Understand | 3 | Problem statement, users, decision to improve, manual workaround, constraints, source discovery, quantified baseline with units and provenance. |
| Plan | 4 | Written requirements and acceptance criteria; architecture/data flow; alternatives and tradeoffs; risk register; milestone scope prior to changes. |
| Build | 4 | Focused source diff and meaningful commits tied to acceptance criteria; reproducible build. Record dependency decisions and why changes were needed. |
| Test | 5 | Unit, integration, property/boundary, historical/data science, browser and failure-mode tests as applicable; command, exit code, count, runtime and revision. |
| Review | 5 | Fresh review of code, model assumptions, privacy, safety and UX; specific findings ranked by severity; fix and rerun; unresolved issues visible. |
| Document | 3 | README, architecture, model/data cards, limitations, reproducible commands, change log, user guide and evidence-to-claim mapping. |
| Ship | 3 | Clean environment build, immutable release/revision, deployed URL or independently runnable artifact, smoke test and rollback path. |
| Automate | 3 | CI workflow running real tests/build, repeatable data checks and evaluation, automated evidence index/checks; failure notifications or documented monitoring. |

Use a consistent test-driven loop: hypothesis or user story → failing test/reproduction (where valid) → scoped implementation → targeted test → full suite as needed → review → fix → rerun → document → verified commit → ship or defer.

Keep failed attempts: why they failed, result before/after, mitigation and residual risk. Record unsuccessful model experiments and CI failures rather than deleting them. No false claim of independent review: request a fresh Codex review/session only if available and appropriate; otherwise label it a separate-pass self-review.

## 5. Codex capability use and fit (25 marks)

Award points for the capability's demonstrated contribution to the result, not for calling tools gratuitously.

| Internal subcriterion | Max | Evidence |
|---|---:|---|
| Understanding/architecture and repository exploration | 4 | Actual source/context inspection; decision record & rationale. |
| Scoped code edits and refactors | 5 | Prompt/acceptance criteria linked to diff, relevant tests and commits. |
| Terminal/test/debug workflow | 5 | Real tool runs, failures, corrective changes, exit status. |
| Review/security and data/model validation | 4 | Review findings, checks, fixes and verified residual limitations. |
| Browser/UX and deployment verification | 4 | Actual observation of public/authorized preview or runnable release, responsive and error/fallback paths; distinguish screenshot from functional test. |
| Automation/docs/Git workflow | 3 | CI, artifact manifests, reproducibility and meaningful versioned history. |

Use the right available capabilities: repository/file inspection, coding, terminal, external official data/reference verification, browser, Git/CI tools and review. If a tool is unavailable, record an alternative and its verification limits. Do not mislabel a product's runtime AI API as Codex development tooling.

## 6. Model and reasoning-effort discipline (20 marks)

This category is a major differentiation opportunity. A selected model screenshot proves the visible setting at capture, not historical execution. The same chat may contain multiple configurations. Never retroactively infer them.

| Internal subcriterion | Max | Standard |
|---|---:|---|
| Actual model/effort identification | 6 | Timestamped visible or provider-confirmed per-task/session model and effort, with evidence pointer; mark unknown when unavailable. |
| Fit between work and selected configuration | 5 | Short rationale for choices (complexity, uncertainty, cost/latency, risk). Not more reasoning for its own sake. |
| Deliberate switching or justified consistency | 4 | Actual observed changes influenced by task demand, or explicit justification for a consistent setting; compare outcome where feasible. |
| Quality and resource validation | 3 | Test/review results linked to the task; actual duration/usage when visible and scoped; do not estimate tokens as facts. |
| Honest, reproducible evidence | 2 | Actual session/turn linkage where available, no fictitious settings, clear missing records and privacy redactions. |

Suggested selection policy (map to available models; these are recommendations, not claimed past use):

- High-capability model at high/appropriate effort: novel hydrology/model design, complex correctness/security review, leakage audit, architecture tradeoffs, difficult debugging.
- Strong coding model at medium effort: multi-file implementation, integration testing, data pipeline, refactoring, browser acceptance.
- Efficient model/low or medium effort: small deterministic edits, docs formatting, simple tests, routine checks.
- Escalate when uncertainty or repeated relevant failures warrant it; de-escalate once risk is understood. Do not repeatedly switch just to collect marks.
- Record actual configuration before starting each major task if exposed and again when changed. If selection is owner-controlled, ask owner to capture it before the run. Never claim to have changed it if you cannot.

Private evidence record (one per meaningful task/configuration segment):
```yaml
session_id: owner-assigned or unavailable
task_id: CR-...
start_ist: observed timestamp or unavailable
end_ist: observed timestamp or unavailable
model: observed exact name or unavailable
reasoning_effort: observed setting or unavailable
setting_evidence: screenshot/log/reference or unavailable
scope: work covered by this setting (not entire unrelated chat)
selection_rationale: concise decision rationale, not private reasoning
capabilities_used: []
verified_checks: []
duration_usage: observed values with scope or unavailable
revision_before_after: verified hashes or unavailable
limitations: []
```
Capture a screenshot or approved session metadata only when supported/available. Do not access hidden chain-of-thought, private system prompts, unapproved logs or other users' conversations. Never invent token counts, model identifiers, thread IDs, or fill empty fields with plausible values.

## 7. CrisisRoute-specific technical priorities

Baseline to reconcile against the actual current checkout: V4 review (28 Dec 2026) reported private source revision b44715b, 73 automated checks, 28 browser scenarios, eight viewport widths and byte-identical offline HTML reproduction. It reported a Velachery connected-flow pilot, a separate Sholinganallur exercise, hypothetical shelters, scenario-based intervention comparisons, and pending daily forecast/outcome collection. It explicitly found no learned model consistently beating its reference baseline. These are reported prior results, not a newly verified execution. Do not regress or overwrite them; inspect current implementation first.

### P0 — Trustworthy model evaluation and data provenance

- Inventory input sources, measured quantity, units, spatial/temporal resolution, coverage, missingness, licensing, original timestamp, retrieval time, version/hash, attribution and intended use. Reconcile coordinate systems, timezone and rate/volume/duration units.
- Candidate parameter expansion: observed/forecast rainfall intensity, duration, accumulation and antecedent wetness; terrain/elevation/depression/slope and data resolution; drainage connectivity, capacity and blockage; rainfall-runoff/infiltration and land cover; water level, outfall/tailwater and tide if relevant/available; road attributes, closure reports, mobility demand; verified facility capacity, accessibility, staffing, critical facilities and logistics. Distinguish physical simulation inputs from trainable features. Do not add an input just because it exists; unavailable or assumed parameters must remain labeled.
- For each candidate feature record causal plausibility/decision relevance, quality, availability at issue time, leakage risk, uncertainty, cost, and ablation results. More parameters may worsen generalization. Prefer parsimonious validated improvements.
- Freeze forecast issue snapshots before outcomes. Keep observations, proxies, synthetic scenarios and missing/unknown separate. A later forecast/model estimate is not street truth; no imputed dry labels or invented negatives. Deduplicate by stable key, keep immutable historical predictions and audit corrections with timestamps.
- Use chronological storm/event-level splits (and geographic/site holdouts when feasible), never randomly split correlated cells/windows as if independent. Fit preprocessing only on training; no future information, post-event closures, outcome-derived features, test-time threshold tuning or repeated peeking. Use rolling train/validation windows with a final locked untouched test set; if final set is used for improvement, mark it consumed and obtain a fresh holdout. Only train after labels mature and provenance checks; preserve model/data/feature version and seed.
- Compare against meaningful fixed baselines: rain climatology/frequency and persistence; water-level persistence; elevation-only hotspot ranking; current physical/heuristic model as appropriate. Evaluate frequency of events and sample size, calibration/Brier loss, discrimination where appropriate, precision/recall, false negatives and false positives, lead time, depth/level MAE or other unit-appropriate error. Report confusion matrices, thresholds, uncertainty and subgroup/site/storm errors; do not present accuracy on a few rare positives without counts. Use metrics appropriate to target and avoid comparing different units.
- Report physically meaningful model checks: nonnegative water depth, no impossible mass creation, volume balance within documented tolerances, sensible sensitivity to rainfall/drainage/closure under constrained scenarios, bounds and missing values, conservation of assigned/unassigned demand, no route through excluded segments, shelter capacity constraints, reproducibility. Do not assume every response must be monotonic if actual network dynamics can explain exceptions; document them.
- Demonstrate the candidate model beats a frozen simple baseline by a predeclared meaningful margin on sufficiently representative independent events, with acceptable calibration/miss rates and uncertainty. Define exact threshold and sample-size rationale before testing; insufficient evidence means no promotion. Avoid declaring an exact numeric threshold without data justification.
- Keep experimental AI in shadow mode, with no authority to change routing, alerts or operational decisions. A model registry records version, target, split, data/version/hash, features, metric, baseline, limitations, decision and next experiment. If repeated learning does not improve, stop, retain best validated baseline, diagnose data/label/model limitations and seek real independent ground truth. Repeating a historical event does not create new evidence.

### P0 — Safe, usable decision simulation and demo

- Preserve functioning offline/rehearsal workflows for scenario comparison, drains, road exclusions, access, shelter assignment, logistics and briefing. Prioritize end-to-end consistency, explainability and visible assumptions. Confirm numerical results in exports match UI and same input snapshot.
- Show three meaningful scenarios with the same input basis; expose assumptions, sensitivity, tradeoffs, resource constraints, and reason an option is better or worse. Do not imply actual people moved or saved.
- Distinguish flood risk vs uncertainty vs unsafe access; unknown areas must not appear safe. Report unavailable capacities and data gaps, distinguish fictional centres, show source timestamps and stale/failed feeds. Road/network closures must fail safely. No operational dispatch.
- Provide a deterministic seeded demo that runs offline and on the authorized hosted preview, with reproducible results, accessible keyboard controls, color-independent labels, responsive desktop/mobile and clear map legend. A concise 2-minute walkthrough is mandatory; add a longer technical demo if useful.
- Scope expansion only when the new region's data and baseline validation are sufficient. Otherwise mark it unsupported or a clearly separate synthetic demonstration.

### P1 — Automation that has actually run

- Identify existing scheduled forecast capture and validation task. V4 review says first daily run was pending; check real outcome rather than assume success. Verify idempotency, retry handling, timestamps, missing data and readback using a safe test fixture or authorized actual run; document actual status.
- Freeze each future forecast before outcomes, acquire lawful verified observations after event, compare frozen predictions, append outcome/review, and update shadow model only from confirmed matured labels. Keep external automation pending/failed when not verified; prevent silent duplicates and label corruption.
- Provide stable command(s) for unit/data checks, historical replay, model comparison, browser smoke, package build and evidence validation. CI should fail on real regression and report relevant logs. Keep existing commands and workflow if already sufficient; no fake green status by skipping checks.
- Public-safe automation output: scheduled/triggered timestamp, issue/outcome IDs, data versions, count/quality, actual success/failure, CI run URL/artifact and checksums. Never automatically publish sensitive logs or raw local weather/household details lacking permission.

### P2 — Polish after P0/P1

- Clear product story, map/report clarity, fast loading, robust error states, mobile usability, accessibility, safe shareable briefing. Deliver a compelling demonstration of actual decisions, not a decorative feature montage.
- Optional extra parameters, geographies, integrations or UI enhancements only when acceptance criteria justify them, time permits, and regression risk is low. Freeze scope before submission; reserve time for clean build, evidence, release and independent audit.

## 8. Engineering gate and release proof (15 marks)

| Internal subcriterion | Max | Evidence |
|---|---:|---|
| Working core end-to-end | 5 | Actual independent demo with frozen inputs and consistent outputs; runnable release or deployed preview. |
| Correctness/reliability/security | 4 | Passing relevant tests, edge cases, known limits, no serious unaddressed security/safety issue. |
| Reproducibility/performance | 3 | Clean checkout/build/install, pinned dependencies and data/seed/version/hash, actual runtime and reproducibility evidence. |
| Usability/accessibility | 3 | Responsive browser/device checks, clear uncertainty, understandable exports and fallback/error states. |

Before marking a milestone done:
- Verify targeted tests and all required regression checks after final edits; exact commands, counts, exit codes, environment and revision. A mock is a mock; a skipped test is not passed. Never present developer-authored expected output as a measured result.
- Review final diff for hidden assumptions, leakage, regressions, safety, credentials, license, untracked/generated files and unintended changes.
- Inspect real UI or generated output, especially responsive widths, accessibility, labels, maps, numeric consistency and export. Use screenshot only for what is visible; verify interactions separately. Distinguish physical-device, emulated, headless, manual and mock tests.
- Build packaged artifact from clean checkout; smoke test actual deployed or runnable result. Record SHA-256 and revision. Ensure packaging has setup instructions, data credits, known limitations, sample data and no secrets. Where impossible, mark blocked.
- No release-ready verdict with critical safety correctness issue, failing mandatory CI, unreproducible build, missing demo or misleading prediction claims. Fall back to last stable rehearsal-only build if needed. Do not publish without authorization.

## 9. Problem worth solving and originality (10 marks)

| Internal subcriterion | Max | Evidence |
|---|---:|---|
| Real problem/user fit | 4 | Specific decision-makers, workflows and documented constraints; evidence of need, not just dramatic impact claims. |
| Distinctive solution | 3 | Compare reputable existing approaches and clarify what CrisisRoute adds; cite sources, no copycat assets. |
| Measurable improvement | 2 | Repeatable comparison against current workaround or baseline with assumptions, impact/cost tradeoffs and limitations. |
| Practical deployment/maintainability | 1 | Narrow realistic pilot, data/license/operation costs, human oversight and path to scale. |

Use a synthetic district rehearsal to show how different interventions change unmet requests, excluded segments and decision priorities under the same assumptions. A real-world impact claim needs independent field evidence. Publish uncertainty, failed AI trials and next data needs; judges must be able to distinguish scientific rigor from simulated precision.

## 10. Evidence system — capture during work, not after the fact

Adapt existing directory names and exporter if present. Do not create parallel duplicate evidence systems unnecessarily. Recommended public-safe repo structure:

```text
AGENTS.md
CODEX_COMPETITION_PLAYBOOK.md
README.md
docs/
  SPEC.md                 # or actual existing specification
  architecture.md
  STATUS.md               # current verified milestone, open risks, next action
  decisions/              # decision records
  data-card.md
  model-card.md
  evaluation/             # frozen evaluation methodology, aggregate metrics, limitations
  evidence/
    INDEX.md              # stage -> evidence -> revision -> verification status
    CHECKS.md             # command/result/run links, public-safe only
    RELEASE.md            # immutable revision, artifact hash, demo, rollback, smoke
    SCORECARD.md          # current 100-mark audit and gaps; distinguish aspirational
.github/workflows/        # actual CI where appropriate
```

Private evidence stays separate: owner-authorized private-evidence/sessions and transcripts, raw screenshots, sensitive metadata, local exports or a private archive. Preserve existing .gitignore rules for /private-evidence/, /START-HERE.md, /Codex-Evidence-Pack*, .env and .env.*; verify staged files and already-tracked sensitive paths before any commit. Do not automatically store private files in Git; no forced push, visibility change or submission. If repository has no authorized remote, prepare local commits/patches or handoff notes and state what remains.

Evidence index row fields: evidence ID, task ID, lifecycle stage, rubric category, claim/outcome, status (verified by us / independent CI / documented by prior run / participant claim / proposed / failed / blocked / unavailable), revision/data hash, command or artifact, observed timestamp with timezone, limitation and next action. Same evidence may support multiple categories if it independently addresses their standards; do not multiply counts or claim repeated runs are different tests.

At each meaningful checkpoint, update the existing public-safe status/index and return a session summary. Where available, save sanitized reproducible artifacts with source while preserving the raw private copy. Record failed checks and corrective actions. Commit only actual scoped changes on an authorized branch; push only as the owner has authorized. Never claim a commit/push/CI run that has not been observed. At session end, when owner asks for Save evidence Sxxx, follow existing AGENTS.md export rules including visible transcripts, missing turn disclosure and private location; do not reconstruct unseen telemetry. Request owner capture of model/effort/tool screenshots in real time where Codex cannot access them. Final pack should reconcile actual artifacts and fit the organizer's required size/format; retain original reviewed evidence privately. Existing guide mentions under 10 MB; reconfirm current form.

## 11. Independent evaluation mode (use before every major release)

Trigger phrases: "Evaluate CrisisRoute", "Judge this revision", "Audit for submission", or explicit evaluation-only request. Do a read-only evaluation: do not silently repair the product, modify tests, or update evidence results while judging. An authorized follow-up implementation can fix findings.

1. Freeze revision, artifact/data hashes, evaluation date, environment and evidence scope. Verify current status independently from prior claims. If comparing revisions use same rubric/split/test conditions.
2. For each subcriterion in sections 4–6 and 8–9, record max, awarded mark, artifact/path or URL, observed result, confidence, missing proof and precise next improvement. Add only within cap. Use integer marks: zero for no evidence; partial for incomplete/retrospective/mocked/limited evidence; near-full for substantial verified reproducible performance; full only when strongly demonstrated. Unavailable model/evidence gets no assumed marks. A score is a conservative internal estimate, not an official outcome.
3. Grade product functionality separately from workflow. Verify proof of actual tool use and model selection, not just README claims. CI green only counts for what CI actually executes. Reconcile claims against source/test files, logs, screenshots and live results; do not assume all features work. No self-credit for effort, commit quantity or untested claims.
4. Provide two scores: current documented/verified score; realistic conditional potential if identified gaps are fixed with evidence. Clearly distinguish projected outcomes. Do not award points for proposed work. Report score changes from previous audit by category, including negative changes and reasons.
5. Review eligibility gate and critical release blockers independently of score. Verdict: READY FOR OWNER REVIEW / CONDITIONAL / NOT READY. A high score cannot waive safety or submission compliance.
6. Rank actionable gaps by expected legitimate rubric marks recovered, user value, cost, risk and deadline feasibility. Explain tradeoffs and limit the next sprint to the highest-value work. Do not claim quantitative prize-winning probability from the small competitor sample.

### Evaluation report template

| Category | Max | Current | Potential | Strongest verified evidence (path/run/revision) | Missing proof |
|---|---:|---:|---:|---|---|
| Lifecycle Coverage and Depth | 30 | | | | |
| Codex Capability Use and Fit | 25 | | | | |
| Model and Reasoning-Effort Discipline | 20 | | | | |
| Working Result and Engineering Craft | 15 | | | | |
| Problem Worth Solving and Originality | 10 | | | | |
| TOTAL | 100 | | | | |

Provide subcriteria breakdown, evidence confidence, assessed revision, verified counts, baseline comparisons, limitations, stage coverage, mandatory deliverable checklist, highest-impact five gaps and GO/NO-GO. In evaluation-only mode output this report to chat; save a private report only if requested/authorized.

## 12. Handoff and final submission checklist

Every milestone response should contain:
- Task ID, status and verified revision/branch (or unavailable).
- What changed and why, acceptance criteria, actual decisions/tradeoffs.
- Validation commands/results, failures and fixes, model metrics/baselines when relevant.
- Actual capabilities and model/effort records with scoped evidence/missingness.
- Evidence saved (path or link) vs owner action needed; no claim of saving to owner's local computer.
- Scorecard delta or affected criteria, current blockers, highest-value next milestone.

Before final release (target 4 Jan 2027, verify owner's actual deadline):
- [ ] Current product spec and source provenance verified; no confidential or unauthorized data.
- [ ] Full regression and clean release checks pass; actual CI status verified on final commit.
- [ ] Model performance compared against predeclared baselines on independent evaluation; shadow status preserved unless rigorous promotion criteria met.
- [ ] README with quick start, live/runnable demo, screenshots, reproducible tests, architecture, data sources/licenses, limitations and contact or issue route.
- [ ] Public-safe repository, AGENTS.md, authentic history, tagged release/artifact, final smoke test; public visibility only after owner authorization.
- [ ] Evidence pack with stage mapping, actual Codex capability/tool traces, observed model/effort settings, test results, failures and corrections, reviewed private attachments where allowed.
- [ ] Complete final rubric scorecard with links; no fabricated scores or unsupported claims.
- [ ] Two-minute judge walkthrough: problem → scenario baseline → intervention comparison → model evidence and honest limits → end-to-end output → Codex journey/CI → next real-data step.
- [ ] Submission form and exact required inputs verified, including project title, repository, evidence pack, live URL/runnable release; owner confirms registered account and workshop window. Owner reviews and submits.
- [ ] Freeze final package/hash and keep backup; stop unnecessary feature development once release criteria are met.

## 13. Begin now

Your first output after installing this contract should be a verified current-state assessment, not a rebuild or fabricated score. Identify the actual repository path, latest release, existing AGENTS and evidence pack, working test/deploy commands, current model validation results and the most valuable rubric gaps. Then propose or execute the next authorized small milestone with real validation, evidence and a concise handoff. Repeat until readiness gates pass or the deadline demands a clearly labeled constrained release.
