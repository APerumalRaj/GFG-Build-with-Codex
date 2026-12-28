# CR-10 · V5.3 · Field checks and independent time periods

28 December 2026 IST. Baseline main eb2ba6e, existing internal 78/100, potential 89 conditional. V5.2 missed 96 of 114 qualifying days and had zero exact street matches. Do not use those cases to tune this study. No authorized change to the hosted site, submission, audience or private service. Keep all previous exercises, identities, hypotheses and warning text.

## Why this milestone

A duty officer needs to know which observations can support a decision, whether a drain assumption changes a rehearsal, and whether rainfall actually helps anticipate a local change in an instrument reading. Counting airport rain or absence of flood reports as street truth would produce a misleading result. Use measured channel, lake and underpass instrument readings as their own targets. The street pilot stays in Velachery. No routing at new locations.

## Frozen before reading target values

Inspect only catalogue, timestamp coverage, registry joins, provider schema and file identities before this plan. Use Chennai DSS via UngalSoththu / CashlessConsumer revision e8db7c44ebb36aa4a7e04b20dc2935ae2253d0c6. Use srg_rain, awlr_waterlevel, stations/srg and stations/awlr_44. No raw redistribution. Fixed sites have repeated 11:00 IST readings and nearby dated rainfall. Never switch sites or omit an unfavourable period. The previously scored Veerangal and CR-08 subway targets are excluded.

| Site | Class | Rain gauge |
|---|---|---|
| Ambattur | Lake | CHNZ07SRG02 |
| Korattur | Lake | CHNZ07SRG02 |
| MGR | Canal | CHNZ10SRG09 |
| Padi Kuppam | Canal | CHNZ08SRG04 |
| Ganesapuram | Subway | CHNZ05SRG10 |
| Villivakkam | Subway | CHNZ08SRG04 |

Require unique registry joins and distances no greater than 5 km. Straight-line proximity does not establish shared catchment. Convert combined_datetime with Z to IST. Reject missing, duplicate, sentinel (−9999, −999, −99, 9999) and non-finite level readings. No manufacturer datum, units, sign convention or health log is established. Report native readings only. Do not assign metres, flood depth or passability. Flat sequences deserve investigation. Reject negative, over 1,000 mm, duplicated or missing gauge entries and preserve reported zeros as entries with uncertain meaning.

**Prediction.** At 11:00 IST on the preceding day, estimate the same site's reading at 11:00 on the target day. Require 10:00 and 11:00 issue-day readings. Use forecast precipitation for 24 hours ending from issue+1 through issue+24. Each value is a previous_day1 GFS global or ECMWF IFS 0.25° estimate requested at station coordinates. Require both complete, nonnegative and finite. Check coordinates, units, IST offset and continuous hourly labels. This retrospective fixed-lead series is not a single issued bulletin or evidence of receipt. Never use later observations, gauge dates or same-day rain totals as predictors.

**Method.** Fit each site separately on target dates 15 September–25 October 2025. The four-day period and longer gaps below separate calendar blocks. No tuning on test periods. Use unchanged level as reference. Two fixed ridge regressions predict change from the prior 11:00 reading, with intercept and penalty 10 on standardized features. Shrink coefficients given only a few weeks of samples. Zero variance uses unit scale. The level-only model uses the initial reading and one-hour difference. Add log1p of each forecast total and log1p of the largest hourly value across both sources for the weather model. Require 12 training pairs and at least one change to fit. Report unsupported sites and shortfalls. Freeze fitted parameters and versioned data hashes before scoring. Target values from 26 October through 2 November, and 24 through 27 November, are not used for fitting or scoring.

**Tests.** Block A covers 3–23 November 2025. Block B covers 28 November 2025 through 17 February 2026. Compare at identical eligible pairs by site and period. Count unavailable pairs, changing readings, unchanged runs and mean absolute error for each method. Include errors when the instrument changed. Use MAE only within a site. For the weather model vs persistence report a paired 95% percentile interval of mean error reduction via 2,000 seven-day block resamples anchored on the first target date of each period, seed 5310, excluding empty blocks. A short period is inherently uncertain.

**Rain context.** Independently of fitting, retain nearby daily records on matching target dates, show how many pairs can be linked and summarize outcomes on dates with at least 25 mm. Also show the count under a one-day earlier gauge label. For a conservative regional event grouping, join qualifying dates across all four gauges when separated by at most three days. Use only groups with at least three complete, below-threshold days on both sides and no missing gauge dates inside the group. Groups spanning period boundaries or touching the gaps are censored. Include a daily comparison on the qualifying local dates per group. These are date clusters under an archive rule. Meteorological independence, timing of the accumulation and street impacts are unknown. Related weather years overlap prior studies. Do not claim an independent field trial.

**Decision.** Research continuation at a site requires at least 10% lower MAE than persistence, no worse than the level-only model, a positive interval lower bound and no worsening on changing cases in both periods. Require at least 12 paired days and five changes per period plus three complete local rain groups overall as a minimum screen against one event dominating. These exploratory thresholds cannot certify safety. No operational promotion, even if met. Retire every opened case. No retuning on this evaluation.

## Deliverable and acceptance

- Expose coverage, errors, wet-period context, coordinates at public instruments and limitations in a mobile-friendly offline review. Keep the failed checks. Provide a script and a pinned input gate for reproducibility.
- Rehearse three matched drainage conditions on the existing mapped pilot, with the same weather, demands and network. Show blockage, restricted outlets, capacity assumptions, water accounting, blocked segments and shelter shortfall. Report scenario changes without taking action. Keep physical equations and the dated book unchanged.
- Provide a private offline field workflow for timed, attributed observations at the existing checkpoints. Collect measured standing water, road status, local rain and drain evidence, including verified dry coverage. Match only completed dates to original probabilities. Withhold uncertain dry cases, conflicts and missing data. No automatic ingestion into the book, model, simulation or routes. Never fabricate observations for a demo. Export only aggregate audit results and an empty collection form.
- Test first where feasible. Check time separation, invalid inputs, missed evidence, equal comparison sets, reproducible scores, numerical conservation, unknown states, UI, private export and navigation. Run existing regression, clean rebuild and smoke checks. Record failures and actual settings or unavailability privately. Preserve the working V5.2 release for rollback.

## Before the evaluation run

All six requests returned the same model grid and identical paired hourly series. Count one shared regional weather signal, six separate instrument targets and four gauges. All six sites passed the training coverage rule with 16–30 usable pairs each. Keep all sites. Scoring is a rolling 24-hour comparison using each new starting reading, without updating parameters. The candidate and the two references see exactly the same cases. Censor any gauge group without complete three-day margins within its own block. No scoring yet.
