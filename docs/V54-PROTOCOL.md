# CR-11 · V5.4 · Can we improve next-day estimates?

29 December 2026 IST. Starting revision 63bab53. The previous developer estimate was 78/100 with conditional 89. No change to the owner site, forecast storage, scenarios, access or alerts. The release is an offline rehearsal. The point of this test is to tell a reviewer when a change helps an instrument estimate and when it fails. No instrument can establish street depth, flood risk, discharge direction or passability without verified datum and field matches.

## Evidence before this lock

V5.3's weather regression lost 11 of 12 comparisons to the latest reading. Never retune on those dates. Reuse the exact frozen weights and original weather feature definitions as one comparator. The six instruments have later data, including two subways, two lakes and two canals. The date-only rain archive for the linked gauges stops by 17 February 2026. The six new Open-Meteo requests from 18 February through 17 August 2026 resolve to one identical regional pair of GFS and ECMWF series. Use them to reproduce the original model and describe forecast conditions. Do not call them local measurements.

The start and end dates, timestamp counts, station identities, weather response integrity and the first training slice alone were inspected for this task. Ambattur has no complete timestamp pairs in the last period. Keep it in the report. Training shows repeated values, short fluctuations and a transition to zeros at Ganesapuram. A zero has unknown meaning. Earlier tasks inspected related months, distinct V5.1 subway series and airport weather. This is a new temporal test for these six targets in the same archive. It cannot prove an independent storm trial. Preserve the V5.3 gauge and sensor records separately.

## Calendar and data quality

Use the same 11:00 IST prediction as V5.3, 24 hours ahead. At target D, issue I is D−1 at 11:00. Fixed training targets are 26 February–6 April 2026. Use 11 April–8 May for calibration. Test A covers 15 May–25 June. B covers 3 July–17 August. Gaps prevent feedback from one score period fitting the next. Each day's observation history ends at I. As dates roll forward, prior readings can be used once available. Never change the calibrated choice after the calibration lock.

- Pin sources and preserve UTC to IST conversion, identity, clock and unit checks. Use the same duplicate, missing, sentinel and negative-precipitation exclusions as CR-10. Skip a comparison if the issue-hour endpoints (10 and 11), the target or either 24-hour weather series are unusable. Keep the first exclusion reason, all eligible cases and the same denominator for every method.
- Available forecast values are fixed previous-day estimates at hourly ends I+1 through I+24. A reconstruction cannot establish original receipt time. Keep a forecast context subset where the two totals average at least 5 mm, the earlier project cut for a wetter forecast. Never treat these as confirmed rain dates. No timed local gauges or authenticated street outcomes were found with this coverage.
- Extra readings only use 11:00 at the six preceding calendar dates and the five quarter-hour readings ending at I. Absent inputs never become zeros. Show all counts, unchanged readings, and the sensitivity to excluding zero readings at either required issue endpoint or target. A separate flag for an all-zero or constant history helps distinguish stability from an instrument fault.

## Fixed contenders

Model selection uses the smallest family that can reduce single-sample noise. The previous unconstrained regression can extrapolate far outside current readings. New rules stay within recent observed values. No verified improvement is assumed.

1. No change, the current 11:00 observation. Use it as the fallback for unsupported inputs.
2. Original V5.3 weather regression, exactly as frozen in data/flow/levelsFit53.json. Do not refit. Also score the old level-only regression.
3. Simple seven-day median of available 11:00 readings including I, requiring four valid values or reverting to no change.
4. V5.4 learns one rule per instrument. Include no change, the seven-day median, the median of the five readings in the last hour (at least three or no change), and the midpoint of the two medians. Each is an estimate of tomorrow's reading. The hourly rule can suppress single-sample noise without carrying a week of lag through a regime change. The midpoint hedges their biases. No weather term in this candidate because the prior weather fit was sensitive to extrapolation and has just one regional input. Keep an ablation of every component.

Use full precision. Select the lowest training mean absolute error, breaking ties in the order no change, daily median, hourly median, midpoint. Require at least 12 paired training dates and five changes. On the later calibration dates require 12 pairs, five changes, at least 5% lower error than no change and no worsening on changing cases. Otherwise retain no change. The guard is conservative given little data. No alternate rule if a selection fails. Record counts, all errors, the decision and failure. Freeze the selection in Git before either test is scored. At scoring the rule can use only the most recent measurements. Include a paired comparison with the simple daily median to show whether the calibration adds value.

## Scoring and decisions

- Primary metric is mean absolute error (MAE) for each instrument and period separately, with paired error reductions versus V5.3 weather and no change. Do not pool native units. Also compute a descriptive count of improvements, ties within 1e−12 and losses, with percent change only for positive reference error. Keep zero-case comparisons visibly unavailable.
- Show errors for changed cases, nonzero endpoints, wetter forecasts and the largest changes (absolute change at least the training site's 90th percentile, nearest rank, and greater than zero). Include 90th percentile absolute error and largest miss. Use paired 95% intervals for mean reductions using 4,000 resamples of nonempty seven-day calendar blocks anchored to each period start, seed 5411. Show how many blocks. These are exploratory intervals without adjustment for multiple comparisons.
- Require in both periods at least 20 matched days and ten changes, four nonempty weekly blocks, at least 10% lower MAE than no change and V5.3 weather with strictly positive paired lower bounds, and no worsening on changing dates versus either. These floors prevent single-week evidence and trivial gains from qualifying. This is a limited screen for further research. A tie with the simpler median cannot establish extra value. Check misses on large changes and rain context explicitly. No operational promotion even if a screening rule passes.
- Preserve all outcomes. No holdout tuning or automatic activation. If performance is mixed, present failures. Compare later storms only under a new protocol. For reproducibility, provide an alternative arithmetic implementation, a test of future isolation, portable offline integrity checks and clean packaging. Replays confer no new evidentiary weight.

## Owner review workflow

Keep the existing Field checks and forecast views. Add a mobile and desktop comparison where a reviewer can switch instruments, periods and case subsets, see missing evidence and export results. Include an offline calculator for a dated 11:00 reading history with the frozen rule, explicit limits, missing-input handling and no persistence. Verify invalid values, fallbacks, abstentions, export consistency and earlier tests. Obtain new field evidence only through independent authorized review. Preserve all raw inputs outside the source archive.

## Calibration lock before testing

Training provided 215 paired cases. Calibration provided 147. The training winner was the latest reading at Ambattur and Ganesapuram. The weekly median passed at Korattur. The recent-hour median passed at MGR and Padi Kuppam and failed at Villivakkam, where the latest reading remains the fallback. Do not substitute the midpoint even though it won the MGR calibration window. Use the fitted choice stored in data/flow/levelsFit54.json for every test case. Six new requests again returned only one shared forecast series. Finite instrument values are checked using V5.3 rules. Any output here is in instrument scale, with unknown vertical reference. No new outcome score was opened before this lock.
