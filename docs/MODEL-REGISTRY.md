# Model and data registry
The release remains experimental. These are runtime statistical and physical models, separate from development-model selection.

| Version / target | Data and partition | Inputs / baseline | Result / decision |
|---|---|---|---|
| velachery-flow-1, physical inspection ranking | GCC NEM 2020 six reported sites, 379 of 1,898 land cells, locked in 812568b before scoring | 45 x 44 terrain, mapped wet cells, population proxy, rain and assumed losses/drains; low elevation | Both 2/6 exact, adjacent-cell halo 5 vs 6 with broader area; do not tune on this inventory |
| rain logistic v1 | Anna University gauge, Jan–Jun 2024 + Jan–Feb 2025 complete pairs; Mar–Apr 2025 development 61 days | Previous-day GFS/ECMWF log totals, maxima, disagreement; constant training frequency | Brier .028 vs .03196, 1/2 hits, one extra; refit on expanded train, no promotion |
| rain logistic v2 | Fit 267, May–Jun 2025 40 usable testing days | Same five features; constant freq | Brier .07147 vs .04753, 0/2 hits, 3 extra; 21 missing days; rejected for operational use |
| level ridge v1 | Veerangal Odai, Sept–Oct 2025 train 270; November 30 windows | Recent lagged readings; last reading | MAE .016743 vs .015333 in instrument units |
| level correction v2 | 300 train, December 31 windows | Recent changes, half-weight regularized correction; persistence | MAE .012595 vs .012581; rejected |
| level causal median | 330 initial windows; Jan–Feb 2026 fresh 58 windows | Last 21 matured changes matching trend, require seven, cap .05; persistence | MAE .006552 tie, all 9 changes missed; no promotion |
| daily checkpoint log | Future manual attested checkpoint outcomes, no confirmed records as of baseline | Assumed logistic starting weights, hourly simulated excess, rain and disagreement; fixed start weights | Uncalibrated shadow model. Earlier frozen predictions immutable. Missing/dry distinct, late-weather proxy excluded. V4.1 accepts append-only amendments, effective as of issue time; no model parameter or historical split changed. |

Hash/URL lineage: data/flow/inputs.json, data/flow/SOURCES.md, data/south/POPULATION.md and data/SOURCES.md. Publication status for archived observations is limited to derived values. Do not assume rights for raw data. Evaluation details and reproducibility: docs/FLOW-PROTOCOL.md and FLOW-RESULTS.md. Historical splits retired. No sufficient field sample to define a credible promotion threshold; define a prospective protocol with representative independent storms and a miss-rate constraint before collecting or opening a future holdout. Avoid random splits of correlated time/space records.

## V5 physical scenario family · CR-07

The V5 as-drawn graph is the default exercise. The optional 67 additional inferred links are a sensitivity test. Both use 60 s drain steps, finite storage and a 20 mm/h cell inlet assumption. No parameter was fitted to flood labels. Single-channel uniform-flow agreement, whole-grid conservation and step-size checks are documented in V5-RESULTS.md. These cover numerics only. No change to the dated velachery-flow-1 issue, scoring or learning rule. No operational promotion. The forecast book retains its original v1 identifier alongside its V4.1 implementation.

## CR-08 · Frozen on 28 December 2026

- VOMM weather-code frequency table with 12 prior examples of smoothing, 48 h maturation and 60-day lookback. Frozen for testing as of August 1, 2026. The July update history missed all 44 subsequent qualifying rain windows at the 0.50 cutoff. Reject for operational classification.
- VOCI separate revised logistic trial. Refit with June–July reports under fa4ce00. At the common 0.20 threshold, hits rose from 24 to 41 of 71 with 40 extra false flags relative to the initial fit. The two uncertainty intervals include zero. Against the original table it missed eight more positives. Reject for decisions.
- Four per-station level-change slopes fitted through May and frozen for June and July–August checks. No station meets the changed-example count in both periods. Keep the persistence reference.
- The response review is a transparent policy comparison and audit calculation. The three 2026 school decisions and 2015 audit are excluded from fitting. No parameter, trial date, report or historical label is promoted to the daily learning book. All periods in V51-RESULTS.md are consumed, including Kochi. Diagnostic reruns may check reproducibility only.

## CR-09 · V5.2 frozen research decisions

| Target | Fit and comparator | Held-out result | Decision |
|---|---|---|---|
| Daily Tharamani ≥25 mm | dd1fcec · standardized five-station logistic vs training month, local-only, persistence and never flag | 18/114 at 17%, 84 false, 19/24 severe missed. Brier gains 0.00036 and 0.00074 over month | Fail both periods |
| VOMM six-hour current rain | 9a0cc4b · standardized weather and calendar logistic vs grouped forecast, time-only and rate baselines | 65/101 at 20% with 87 false vs 64/101 and 89 false. At 50% detected 31/101 with 17 false | Uncertain gains, first-period misses worse. Retain in research |
| Velachery street inventory | dd1fcec · identical selection budget, three locked rules | All 0/3 exact. Default with margin 2/3 at 74.8% coverage | Descriptive only |
| Field pairs | As-issued base and adaptive probabilities compared at 50% | Test fixtures only for this task | Read only. No new tuning or operational use |

The [pre-score plans and results](V52-RESULTS.md) cover all studies. The comparison methods and cutoffs in this section are application research choices. Codex development settings are recorded separately when available.

## CR-10 · 24-hour instrument change

Protocol 669a234, fit 9d61350, consumed scores 43cb293, independent solver check a7c9fdb. For each instrument hold the last value, predict its change from recent level history, or add archived forecast rain. Fixed ridge penalty 10 with training-only scaling and 16–30 pairs per site. Short training history and uncertain sensor stability restrict generalization. Weather lost against no change in 11/12 comparisons. Even the one improvement failed the interval test. No site passed the combined gate. Native units only. No operational or online learner change. The separate checkpoint comparison tests frozen forecasts in memory. No actual street score available. See [review](V53-RESULTS.md).

## CR-11 · V5.4 bounded observation rules

Frozen protocol bae0e8d, selected rules 775cb6c and retired results 9b8d321. Predict each station’s reading 24 hours after 11:00 IST. Compare the unchanged reading, prior level and weather regressions, seven-day median, hourly median and midpoint. Training MAE chose one of four bounded rules per instrument. A later block assessed the choice against no change. The trial uses observed prior levels up to the issue time and never refits during either test block.

Korattur uses seven days. MGR and Padi Kuppam use the last hour. Ambattur, Ganesapuram and Villivakkam retain the latest reading. Overall 11/11 scorable comparisons improve on V5.3 weather. Five improve on no change, five tie and one worsens. Only MGR passes both periods. The worst MGR miss is unchanged against no change. Study status is research only. No production changes. See [complete evidence](V54-RESULTS.md).

## CR-12 · V5.5 rapid gains

- Development model, selected reasoning effort, precise session ID and scoped usage unavailable. The owner's prior preferences do not establish the settings used. No switching claim. The following entries concern application models only.
- bc7e0b0 locks a pooled L2 logistic model with local and network rainfall, seasonal terms and recent changes in reference storage. A small transparent fit allowed an exact no-rain comparison and a second implementation. Training 9,164, calibration 4,193. Fixed threshold 0.21 for full, 0.35 for no rain. The archive probability loss improved against seasonal frequency. Uncertain advantage over the no-rain fit and worse decision costs against repeat blocked promotion.
- 7b58fc5 checks a local rain trigger, positive net inflow and volume limit after two large misses. It detected fewer first rises than the original model over the November follow-up. fb9a998 adds conservative lead-time weather guidance and a volume limit. No forecast threshold crossing in 47 complete days. No operational selection. Retain reported failures and the current V5.4 instrument research unchanged.
- 560b7ec permits a private one-off future test. No training update from an authority decision, estimated weather, simulated label or unmeasured street.

## CR-13 · Local rain and delayed learning

Predeclared in 6a661e1, implementation dadfd30, results 354739f. Local IFS 9 km was selected for local grid sampling, coarse IFS for a lower-resolution control, shared IFS to isolate the sampling effect, and GFS/coarse IFS for continuity. An always-zero comparator exposes the danger of optimizing average errors on mostly dry days. An error-weighted two-forecast blend tests whether earlier local error helps. This is an online weighting rule with no parameter search. Two-day lag and a 28-day history, minimum seven pairs. No post-test threshold changes. No new training on the private book.

The adaptive method failed both primary screens. A later stress period and a timing sensitivity exposed additional instability. No operational promotion. Earliest next comparison needs precommitted acquisition times, a verified observation interval and new cases. The street review compares saved learner probabilities to the fixed comparator without training on the extra report. The outlet view uses the existing full-section approximation. No hydraulic parameters changed. Developer configuration is separately documented in evidence/SCORECARD.md.

## V5.7 · Airport report study

Locked in d7c7efe after protocol 7ac93de. Ridge logistic classifiers for an airport report of at least 25 mm, evaluated at probability 0.20. Only 7 positives among 67 matched training cases. One model uses the newer run total. The candidate adds the older run total and the newer three-hour peak. The control methods are training frequency, two-day persistence, two native 25 mm thresholds and the mean threshold. Brier scores in the first and second periods were 0.07414 and 0.10627 for the single input and 0.08195 and 0.10730 for the candidate. The candidate misses one more positive overall but one fewer ≥65 mm report. Neither period passes. Do not optimize further on either window, and do not promote against these labels. The public receipt attempt produced no prediction. V5.7 does not alter the production of any older estimates.

## CR-15 · Frozen V5.7 fit with a delayed local correction

For Tharamani's 2025 ≥25 mm report screen, keep fit57.json model zero fixed. Estimate one regularized intercept for recent local prevalence, with updates delayed by three days. Compare a seven-day lag, local frequency, a direct forecast rule, D−3 repeat and the unchanged V5.7 fit. See V58-PROTOCOL.md for the objective and freeze. This reduces variable selection risk under rare positives. The choice followed the prior fit's fewer misses at equal false flags. No tuning on the three new blocks.

**Rejected for promotion.** Across 196 days the adjustment caught 8 of 14 reports versus 10 for the fixed model. It removed ten false flags but lost two true detections and failed in each interval. The seven-day variant caught seven. Hold the fixed fit as well. Estimated probabilities, weekly bounds and follow-up at the second gauge cannot justify changing the owner book, warning thresholds or routing. No autonomous retraining. These are application experiments. The developer model selection, reasoning effort and usage for CR-15 are unavailable.

## CR-17 · V5.9 paired intervention robustness (non-learning)
Do not train or promote on the consumed rainfall windows after V5.8's failure. V5.9 preserves the original simulator and all frozen statistical candidates and applies a transparent deterministic paired screen on hypothetical cases. Four conditions and three alternatives locked in V59-PROTOCOL.md before implementation. Full-precision district and per-area deterioration checks reject a favorable district total that worsens another outcome. No probability, cost optimization, label, target threshold or operational model update. V59-RESULTS.md records four synthetic replays, including all six wet candidate trade-offs and dry ties. This is an improvement in decision transparency, not demonstrated predictive accuracy. Developer setting and token usage not available.

## CR-18 · V6.0 · 30 December 2026 IST

Retain the V4.1 street issue contract, saved fixed weights and original learning rule. No new model or refit. The V5.8 rolling adjustment missed 6/14 qualifying reports and the fixed model missed 4/14. Substituting a new calibration on those retired dates would undermine the comparison. V6.0 tests the original predictions against separately corroborated evidence using the [predeclared screen](V60-PROTOCOL.md). The [examples](V60-RESULTS.md) are synthetic. No qualifying new field dataset was available. Keep the learner in research mode.

Separate targets remain frozen. The earlier V5.5 four-reservoir receipt was reproduced. A V5.7 airport research receipt was acquired before the interval and independently re-fetched inputs reproduced it. Neither has a due outcome at this review. No thresholds changed and no proxy enters street training.

Developer configuration is distinct from the application models. The initial protocol records the runtime identification available at planning. It provides no selector capture, reasoning-effort setting or scoped token measurement. No verified manual switch or new configuration credit is claimed. The task combined timestamp checks, statistical comparison and browser regression under one scope.

## CR-19 · V6.1 · 30 December 2026 IST

Decision recorded in [5543da0](V61-PROTOCOL.md) and implemented in 384460e. Preserve the physical issue version, six input coefficients, update formula, thresholds and prior studies. Change the eligibility rule for the experimental street learner. A saved forecast can fail strict reproduction if a historical version trained on a report now held. Keep that prediction and hold it from corroborated analysis. No second fit, no new geographic or temporal holdout and no predictive gain claimed. [Evidence integrity test](V61-RESULTS.md).

The developer selector, effort setting, per-task usage and switching history were unavailable. Consistency matters across the eligibility calculation, UI and regression review. No inference from user preferences, model output or runtime duration.

## CR-20 · V6.1 release preparation · 31 December 2026 IST

Keep the learner and all comparison methods frozen. The separate, previously issued reservoir exercise has four negative cases and no rapid rise. Its mean probability loss exceeded the repeat comparator. Keep the result outside the street learner. No new threshold, field label, training, deployment or model promotion.

Developer setting evidence is scoped to task preparation. A private owner capture shows **6.3 Astra** with **Max** beside the V6.1 closure request. The preceding planning draft displayed **6.3 Astra** with **Extra High**. Preserve the different labels as shown. Careful review fits the risk of confusing dated evidence, differing exercise versions and publication scope. The captures do not establish the owner's switching intent, response runtime, historical effort or token use. No manual change by the assistant is claimed.

## CR-21 · Version checks · 31 December 2026 IST

No product model, holdout, calibration or data change. The new privately retained capture shows 6.3 Astra and Max beside the draft version-control request. The risk is carrying stale evidence from one revision to another. Verify exact identities and negative cases. Execution settings, rationale for the owner's selection, token usage and any manual switch remain unavailable. The capture supplies no historical runtime telemetry.

## CR-22 · Export reconciliation and V6.2 evidence

31 December 2026 · Developer configuration only. The private register records seven selector captures and the results of a retrospective metadata review. Preserve earlier documentation as dated observations. No original image, account identifier, per-reply ledger, conversation text or private forecast belongs here.

| Explicit reply label | Development | Judging | Evaluation | Total |
|---|---:|---:|---:|---:|
| `gpt-6.3-astra-wm` | 263 | 0 | 0 | 263 |
| `gpt-6-2-thinking-wm` | 25 | 3 | 4 | 32 |
| `gpt-6-2` | 6 | 7 | 0 | 13 |

Each of the 308 selected reply records carried a model label. None supplied a recognized reasoning-effort value. Seven within-chat label changes appeared in development and one in judging. Manual selection, motivation, token use and backend execution are unresolved. Multiple replies can occur within one task.

For 72 development records, a prompt-derived version hint agreed with the corresponding interval between first and last commit author times. This supports an association across V5.3 to V6.0. It cannot establish which configuration authored a commit or ran its checks. A V5.8 mention during repository recovery was excluded. V6.1 and V6.2 have no matching historical rows.

The seventh image shows 6.3 Astra with Extra High beside the V6.2 draft. It records only the visible selection at that point. The review concentrated on the midnight cutoff, replay integrity, independent evidence and false confirmation risk. Execution effort and any intentional switch remain unknown.

## CR-23 · 1 January 2027 IST · Research hold

The two-hour Mambalam stage task failed the data minimum. No model fitted. The separate noon ridge study fit 28 days, scoring 55 and 38 later complete days. Standardization and penalty were fixed before scoring. Lower error than persistence in both periods was accompanied by 69 false positive directions, unknown gauge semantics and stronger post hoc constant-zero results. No feature subset, parameter or data feed was promoted. See [results](V63-RESULTS.md). Keep any observed stage measurements separate from the constructed Velachery exercise.

Development settings for this resumption were unavailable. No model switch, token use or effort setting is inferred. The primary evidence is the protocol commit before scoring, the failed checks, explicit endpoint amendment, independent calculation, review correction and browser/export comparison.

## CR-24 · 1 January 2027 IST · Planner trial

No fitted model or new training labels. The two predeclared as-drawn cases compare a worksheet with added arithmetic. A false negative means a missed increase in local unmet requests within the simulation. No field label, measured planner benefit or promotion follows. All earlier holdouts remain retired. See [the protocol](V64-PROTOCOL.md).

The initial V6.4 segment has no verified model or effort. The owner supplied a later private image showing “6.3 Astra Extra High” in the composer beside a continuation draft. It establishes the visible selection at capture only. The response runtime, earlier settings, switching rationale and usage are unavailable. No selection change is attributed to the assistant. The higher-risk checks covered consent, paired comparisons and false negatives. The delivery work covered clean installation, replay and browser checks.
