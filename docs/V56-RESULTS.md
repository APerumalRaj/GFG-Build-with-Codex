# CrisisRoute V5.6 · What local rain can tell us

**29 December 2026 IST · Private review · Planning exercise only. Do not use for emergency navigation or public warnings.**

## Decision

Use the new views to identify where to check a forecast or a drain. Keep the original experimental forecast unchanged. The most sensitive local method in the main comparison still missed **41 of 64** qualifying gauge readings and raised **27 false alarms**. Other plausible assumptions reversed the detection advantage. No verified increase in flood prediction accuracy or reduction in real harm can be claimed.

For a Velachery planner, the useful distinction is between a forecast of rain at a grid point, a path that exists on a drainage drawing, and measured water at a street marker. V5.6 shows the evidence for each separately. It does not issue an evacuation instruction or decide that a school or road must close.

## Three things to try in the offline file

Open **CrisisRoute-V5.6.html → Field checks → Local evidence**. No account or API key is needed for the study.

1. **Rain comparison.** Start with all eight gauges in A + B. Change the reporting window. Notice how much the number of detections changes. Choose Alandur, then the January–February period. When no reading reaches the threshold, the app shows a dash for the detection rate. The export contains rainfall summaries for all sites, periods and clocks. It excludes private reports.
2. **Outlet paths.** The default trace follows W178_F5 → W178_F2 → W178_F1. With the standard exercise settings, the second section constrains the estimated path to about **361 L/s**. Lower outlet availability to zero, then select an unresolved reach. A closed outlet reads zero. An undocumented path reads **Unknown**. Check the branch and final outlet on site before relying on the drawing.
3. **Street outcomes.** With genuine observations, use Forecast log to locate the originally saved forecast and its later confirmed result. Use the original daily sheet from Street reports, with the same checkpoint and issue time and a separate evidence source. Review up to 31 daily sheets locally. An empty book remains unscored. Do not enter a test label into an actual book. The example screenshot in the evidence archive uses synthetic records.

## What was measured

Eight previously unscored gauge targets across greater Chennai contributed 1,008 matched station-days over 126 days. The study uses archived forecasts and reported daily gauge totals. Several locations can experience one storm. These are neither 1,008 separate storms nor 1,008 verified street outcomes. Some dates overlap prior studies of different targets.

A qualifying case is a daily reading of at least 25 mm. A hit requires a forecast of at least 25 mm for the same station and date. A severe miss is a reading of at least 65 mm when the forecast was below 25 mm. These are research thresholds. MAE is mean absolute error in millimetres, with smaller values indicating smaller average errors.

### Primary comparison · 15 October to 31 December 2025

624 station-days, 64 qualifying readings across 22 dates, 16 readings of at least 65 mm. The assumed morning window uses forecasts with a nominal 24-hour offset.

| Method | MAE mm | MAE on qualifying days | Hits | Misses | False alarms | Severe misses |
|---|---:|---:|---:|---:|---:|---:|
| Regional GFS and IFS mean | 8.06 | 38.77 | 16 | 48 | 24 | 9 |
| Local IFS 0.25° | 7.58 | 37.23 | 13 | 51 | 26 | 9 |
| Shared IFS 9 km | 8.01 | 36.75 | 21 | 43 | 27 | 6 |
| Local IFS 9 km | 7.68 | 35.50 | 23 | 41 | 27 | 6 |
| Adaptive blend | 7.76 | 36.67 | 21 | 43 | 25 | 6 |
| Always zero | 7.87 | 53.73 | 0 | 64 | 0 | 16 |

**Trade-off.** Local 9 km reduced average error by 4.7% relative to the regional forecast. Recall rose from 25.0% to 35.9% and precision from 40.0% to 46.0%. That means seven more detections and three more false alarms. Only two extra detections came from replacing the shared 9 km point with local 9 km points. The other five are already present with the shared 9 km feed. The two feeds differ in more than resolution. The lowest average error belongs to local 0.25°, which caught only 13 cases. Choosing solely by average error can hide expensive misses.

**Nearby example.** At Alandur, local 9 km caught 2 of 7, the regional forecast caught 1 of 7 and each produced four false alarms. Mean error increased from 7.59 to 7.62 mm. Alandur is a nearby gauge and cannot establish Velachery street depth.

### Did learning help?

The blend uses each station's earlier errors from two to 29 days before the target report, with at least seven matched pairs. It can never consult the current outcome when making a prediction. Actual observation availability by that time is unverified. The morning results below preserve the two primary periods and the separate stress period.

| Period | Station-days | Regional MAE | Local 9 km MAE | Blend MAE | Blend hits / cases | Blend false alarms |
|---|---:|---:|---:|---:|---:|---:|
| A · 15 Oct–19 Nov 2025 | 288 | 9.36 | 9.18 | 9.07 | 9 / 38 | 13 |
| B · 20 Nov–31 Dec 2025 | 336 | 6.95 | 6.40 | 6.63 | 12 / 26 | 12 |
| C · 1 Jan–17 Feb 2026 | 384 | 1.74 | 2.73 | 2.17 | 0 / 3 | 3 |

Neither primary period met the predeclared criteria. The blend needed at least 10% less error than both simpler forecasts, positive lower bounds for both paired improvements, sufficient coverage and events, and no increase in misses or false alarms. Each primary period's exploratory 95% interval for the error reduction against both comparators included zero. These intervals use only six weekly blocks per primary period and 4,000 resamples. In C, the three qualifying observations all occurred on one date. Local 9 km caught one and produced 13 false alarms. The blend's average error was 24.8% worse than regional.

**Timing changed the result.** Using the same dates with same-date hourly labels and a 48-hour offset, local 9 km caught 6/64, regional caught 26/64 and the blend caught 15/64. The comparison changes both alignment and forecast lead time. It cannot tell which change caused the reversal. The daily gauge archive lacks the precise clock and the forecast archive cannot establish what was received at a real decision time. Both alignments are retired. We did not choose the more favourable one after the test.

## Drainage and street evidence

- The model accepts 188 of 316 intersecting reaches after direction, geometry and outlet checks. All 188 were reconciled with the full source drawings. Only three have a traceable path to a marked outlet. The other 185 require more information. The earlier wider audit counted differently. An absent line on a drawing cannot establish a blocked drain.
- The inspection uses the smallest adjusted full-section Manning estimate on the chosen path. The default uses roughness 0.016, 45% loss in Vijaynagar and 70% outlet availability. The outlet F1 needs a placement check. Actual discharge, upstream branching, tailwater and obstruction remain unknown. The slider has no effect on simulation decisions.
- Of 356 entries in the older municipal inventory, 23 contain maximum depths of 2–4 feet. All are in wards 15 and 16 and lack usable event dates. None of the 329 later entries supplies maximum depth. Zone 13 and 15 tables list pumping or disposal arrangements. No maximum was converted into a Velachery label. The drain archive's historical flood distance is also unsuitable as a depth.
- The street review recomputes the original issue from its saved weather and prior evidence. It checks probabilities, features, peaks, weights and update counts before scoring. It requires the latest active confirmation plus a separately referenced owner-attested report, and holds inconsistent markers, reused references and conflicting reports. A wet result needs positive measured depth. A dry result needs a measured zero and all-day coverage. Unknowns and rainfall estimates are excluded.
- The Brier score measures mean squared probability error, with smaller values better. Detection counts use 50%. The app also shows how many issues had earlier learning evidence. A pair of IDs cannot authenticate a source or eliminate selection bias. This review never trains from an uploaded sheet or modifies the book. **No genuine paired street observations were available for this release.**

## Release checks and competition status

Application revision d9f2624 passed **53 Python tests, 167 TypeScript tests and 60 Chromium workflows**. The new views were checked at eight widths from 320 to 1,440 pixels. All 34 data files matched the release manifest. Both offline and local Worker validation passed. These checks verify the software. They do not establish flood-prediction skill. The later comparison in 1419eae matched all 12,096 forecast values and 24 paired intervals. This is a second calculation by the same developer. No independent external validation took place.

During the first portable rebuild at e64b16f, two older simulation tests exceeded five seconds when run concurrently. No numerical assertion failed. With two test workers the same cases finished in 2.16 and 1.76 seconds, and all 167 passed. The release limits Vitest to two workers. It retains every test and the original time limit. The application and historical scores are unchanged.

The owner-only service and its records were untouched. No deployment, public alert, push or hackathon submission was performed. The V5.5 research predictions for 30 December remain separate and pending until 31 December IST at the earliest. No new scheduled run was created.

**Private review is ready. Competition submission is still blocked.** The prior internal estimate stays at 78/100, with 89 conditional. No organizer score above 90 has been verified. Actual developer model selection, reasoning effort and usage were unavailable in this task. The saved history and partial visible exchanges cannot fill that gap. Confirm workshop eligibility for the 4 January 2027 target, obtain a real timed user review, resolve redistribution and private-history concerns, and obtain owner authorization and hosted CI proof before public release. Keep the evidence ZIP private.

### Next accuracy decision

Before testing another model, record the exact gauge accumulation interval, forecast receipt time, units and quality flags. Freeze the next comparison on fresh dates. Collect high-water and confirmed dry observations at fixed street markers, with concurrent downstream levels and blockage inspections where possible. A decision trial should also measure missed shelter shortages, false restrictions and planning time. Current evidence does not support emergency use.

### Source and reproduction notes

The source ZIP contains the locked protocol, reproduction commands, extraction hashes, error comparisons and source notices under docs/V56-PROTOCOL.md, docs/V56-REVIEW.md, scripts/sources56.json and data/flow/SOURCES.md. The private evidence ZIP contains the actual release revision and hashes, detailed test logs, screenshots and Git bundle. Raw gauge inputs are excluded pending rights review. Use the V5.5 files at 1fe557c for rollback.

- [Open-Meteo Previous Runs](https://open-meteo.com/en/docs/previous-runs-api) and [ECMWF model information](https://open-meteo.com/en/docs/ecmwf-api). Daily comparisons derived from hourly estimates.
- [Tamil Nadu DSS archive via UngalSoththu](https://huggingface.co/datasets/CashlessConsumer/chennai-flood-monitor-transactions/tree/e8db7c44ebb36aa4a7e04b20dc2935ae2253d0c6). Daily station reports.
- [GCC SWD sheets extracted by @reclaimchennai](https://github.com/reclaimchennai/chennai-swd/tree/24d32e720368494b50b6fa617e5903a4d4a1aa46) and [GCC municipal plans via @reclaimchennai](https://github.com/reclaimchennai/chennai-monsoon-map/tree/56c3a6a20f93b8f301cfab474cdbafb94a525ef4/data/cdmp). Adapted drainage routes and coverage counts. [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) where applicable.
