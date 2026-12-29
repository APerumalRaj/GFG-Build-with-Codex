# CrisisRoute V5.7 · What the rainfall evidence can support

**CR-14 · Private review · 29 December 2026 IST**

**Fictional exercise only. Do not use for emergency navigation.**

## Decision

Keep the existing Velachery simulation. Use the new tools to examine a forecast, check street evidence and rehearse a shelter decision. **Do not activate the airport model for flood warnings.** The simpler model caught one more qualifying station report for the same number of false flags. The model with additional inputs caught one more of the three highest-band reports. All 15 qualifying reports have an unresolved accumulation code. No reliable street-level accuracy percentage can be calculated.

The exercise, map, routing and shelter calculations remain unchanged. This is an offline release. The owner-only site, forecast book, previous V5.5 research receipt and access settings were left alone. No public alert, external message or deployment was made.

## Five-minute walkthrough

Open the standalone HTML in a modern browser and choose **Field checks → Timed review**.

1. In **Morning rain**, start on 10 October 2024. The three-feature model gave 19.2%, just below the fixed 20% review threshold. The one-feature model gave 23.5%. A qualifying report followed. Select 26 September to see the opposite result on a ≥65 mm report.
2. Pick **Exclude condition 3**. No qualifying reports remain. A dash for recall means it cannot be measured. Choose November–December and 1 December to see a missing report. **Export both periods** includes all dates, filters, methods, misses and known gaps, regardless of selection.
3. In **Street & outlet**, review evidence only if the original readings are available. Compare a measured street depth with water and road elevations. Enter a downstream reading only for a verified path, common benchmark and distinct record. An incomplete pair can still leave a useful street finding. The app never certifies travel.
4. In **Planning trial**, choose Practice and start a worksheet round. Answer the same questions in the assisted round. The pilot gives elapsed times, correct answers, skipped items and unsafe interpretations after both rounds. Reverse the order for the next volunteer. The downloadable record is anonymous and private. Discard removes the in-memory trial.

## What changed in the accuracy study

V5.6 showed that changing the assumed day boundary and forecast lead together could change the ranking. This release holds the forecast window constant. For a Chennai airport morning report on date D, it sums the 24 hourly amounts from 08:30 IST on D−1 through 08:30 IST on D. Hourly values describe the preceding hour. The two archived ECMWF IFS runs start at 17:30 IST on D−2 and D−3. That is 15 or 39 hours before the interval begins. The original delivery time remains unknown.

The target is a **reported ≥25 mm precipitation code** in the 03:00 UTC FM-12 bulletin at station 43279. A high report is ≥65 mm. These are comparison thresholds for the exercise. An airport station, a forecast grid and a Velachery street marker describe different locations. The study cannot identify flooded houses, road closures, displaced people or the effect of an official decision. The endpoint and samples differ from V5.6, so subtracting the earlier percentages would be misleading.

- **Training** used 1 June–25 August 2024. Of 86 possible dates, 67 matched and seven qualified. The model was locked before the two later comparisons. Both logistic fits use ridge regularization and training-only scaling. The single input is the newer forecast total. Extra inputs are the older forecast total and the maximum rolling three-hour amount in the newer run.
- **Test A** used 1 September–26 October. Of 56 dates, 53 matched and five qualified across three weeks.
- **Test B** used 6 November–31 December. Of 56 dates, 46 matched and ten qualified across seven weeks.
- Of 112 test dates, seven lacked an eligible target report and six more lacked a usable report from two days earlier for the persistence comparison. All seven methods used the same 99 dates. Neither gap was counted as dry. All 201 archived forecast runs and the annual station file have recorded identities. Some dates overlap weather studied under other targets. They are not independent storms.

## What the comparison found

These pooled counts describe the matched reports. The predeclared acceptance decision uses the separate periods below. We counted four cost points per miss and one per false flag. This is a deliberately chosen planning trade-off, with no monetary or safety valuation. Probabilities are flagged at 20%. Direct forecast totals use 25 mm. Brier loss is the mean squared probability error, so lower is better.

| Method | Caught of 15 | Missed | False flags | Missed ≥65 mm of 3 | Cost | Brier loss |
|---|---:|---:|---:|---:|---:|---:|
| Training frequency | 0 | 15 | 0 | 3 | 60 | 0.13077 |
| Repeat the earlier station report | 2 | 13 | 12 | 2 | 64 | — |
| Older run | 7 | 8 | 7 | 2 | 39 | — |
| Newer run | 3 | 12 | 2 | 3 | 50 | — |
| Mean of the runs | 5 | 10 | 5 | 2 | 45 | — |
| Newer total alone, fitted | 13 | 2 | 15 | 1 | 23 | 0.08907 |
| Three features, fitted | 12 | 3 | 15 | 0 | 27 | 0.09373 |

The three-feature model caught 80% of qualifying **reports**, but only 12 of its 27 flags matched, or 44.4% precision. For the simpler fit those figures were 86.7% and 46.4%. The newer direct threshold raised only five flags and missed 12 qualifying reports. A higher detection rate comes with a real review workload. These numbers do not describe flood prediction accuracy.

| Period | Brier frequency / single / three | Three-feature hits, misses, false flags | 95% interval for gain over frequency | 95% interval for change in misses vs newer run | Decision |
|---|---|---|---|---|---|
| A | 0.08554 / 0.07414 / 0.08195 | 4, 1, 11 | −0.01200 to 0.01854 | −8 to 0 | Hold |
| B | 0.18288 / 0.10627 / 0.10730 | 8, 2, 4 | 0.01741 to 0.14499 | −7 to −2 | Hold |

Each interval resamples eight calendar weeks together across methods, with 4,000 paired draws. The intervals describe the small available sample. A failed the minimum ten positive reports, the 10% improvement target, the lower-bound test and the comparison with the simpler fit. B improved on training frequency but still lost to the single input on probability error. The candidate missed 10 October, 12 November and 5 December. Both models missed 5 December. The simpler model also missed 26 September. The threshold remains fixed. Both windows are retired.

### The decisive data limitation

NOAA’s processed AA1 condition 3 indicates the start of an accumulation period. Numeric amounts in these records agree with the original bulletin codes but do not settle how long the rain accumulated. This condition is distinct from the original SYNOP iR = 3, which explicitly indicates no precipitation. The latter gives no explicit duration.

| Check on the same dates | A matched / qualifying | B matched / qualifying | What remains uncertain |
|---|---:|---:|---|
| Primary bulletin comparison | 53 / 5 | 46 / 10 | All 15 qualifying reports have condition 3 |
| Exclude condition 3 on either station date | 19 / 0 | 13 / 0 | Detection cannot be measured |
| Require an explicit target period | 32 / 5 | 29 / 10 | Condition 3 persists and coded dry reports drop out |

A separate calculation using the NOAA fixed-width archive, a different equation solver and independently computed periods matched the fit, dates, predictions, tables, losses and resampling bounds. These two file formats carry the same observations. Agreement establishes arithmetic reproducibility only.

## Field evidence and planning impact

**Street evidence.** A measured wet depth must remain positive after allowing for reading error and agree with the difference in elevations. An isolated zero stays unknown. A dry day needs a completed IST date and an explicit whole-day attestation. A downstream reading must come from a verified path within 15 minutes, including across midnight. The time tolerance is an operator check, with no claim about water travel. Only three of 188 eligible surveyed reaches have a documented path in the current map. Placement must be independently checked. The app cannot authenticate the operator or records. Any edit clears the result and invalidates affected confirmations. Leaving the view clears the fields.

**Planning pilot.** The two rounds use the original Velachery simulation at H+3, 120 mm in six hours. The baseline has 4,046 simulated requests and 990 served. The 3,056 unmatched requests fall to 2,916 with clear drains and 2,477 with clear drains plus a 500 L/s pump. The difference of 579 is a scenario result. There is no evidence that 579 people were rescued or that any official erred. All trial checks used practice inputs. No independent planner has completed a measured trial in this release.

**Prospective check.** At 18:28 IST on 29 December 2026, the forecast run initialized that day at 12:00 UTC was unavailable. The older run alone was insufficient for the 31 December airport interval. The application withheld the research prediction. There is no new receipt or future outcome to score. In the separate V5.5 exercise the 30 December day is still pending, with no early check or replacement here. Forecasts, later estimates and verified street observations stay separate.

## Verification and readiness

The full run on **main · 6a7b25e**, the application revision, passed 63 Python tests, 181 TypeScript tests and 65 Chromium workflows. The five V5.7 workflows include keyboard use, study export, temporary street inputs, both pilot orders and three views across eight emulated widths from 320 to 1440 px. The browser tests validate software behavior. They do not constitute a measured human review. Initial import and type failures, a stale-confirmation correction, a deliberately altered probability and the failed public forecast attempt are retained in the private logs.

The private package adds documentation after the application revision. See release.json and chronology.txt inside the evidence ZIP for the final revision, clean.log for the extracted build, reproduce.log for the numerical replay and bundle.log for history verification. The standalone HTML is 2,664,119 bytes with SHA-256 `a9ed67c16dc5e7e8f54f011c59c50d998a1882080df42e964afe9c53b6133ba6`. The source omits owner hosting configuration and raw data. The separate evidence ZIP contains private history and must remain private. V5.6 at f2a4f65 is the rollback.

**Private rehearsal only.** The internal estimate is unchanged at **78/100**. Lifecycle 27/30, Codex capability 24/25, developer configuration 6/20, engineering 13/15 and problem value 8/10. The prior conditional estimate of 89 is unverified. There is no official score above 90. Actual developer selector, effort and usage were unavailable in this session. No change in those settings is claimed. The evidence includes a partial visible exchange record and logs, not a complete account export.

Before the 4 January 2027 personal target, confirm the workshop window and eligibility. Obtain real volunteer results, preserve authentic developer configuration evidence and resolve rights and owner approval for a public-safe repository and hosted CI. For stronger predictive evidence, the next useful input is a set of verified gauge start and end times, genuine forecast receipt timestamps and matched street observations, including known dry days. Use new dates with a locked plan. The measured gains against a direct threshold do not establish operational safety.

### Reproduction and sources

The source includes docs/V57-PROTOCOL.md, docs/V57-REVIEW.md, docs/REVIEWER-TRIAL.md, data/flow/SOURCES.md and scripts/sources57.json. From the extracted source, use Node 24, install dependencies with `npm ci --no-audit --no-fund`, then `npm run build` and open dist/index.html. For the complete offline suite run `npm run check` with Chromium, `python3 -B -m unittest discover -s tests -p 'test_*.py' -v` and `node scripts/validate-artifact.mjs --offline`. The separate server validation requires the private checkout.

- [NOAA ISD field definitions](https://www.ncei.noaa.gov/pub/data/noaa/isd-format-document.pdf), [2024 station CSV](https://noaa-global-hourly-pds.s3.amazonaws.com/2024/43279099999.csv) and [fixed-width archive](https://www.ncei.noaa.gov/pub/data/noaa/2024/432790-99999-2024.gz).
- [Open-Meteo Single Runs](https://open-meteo.com/en/docs/single-runs-api), ECMWF IFS. Derived forecast totals, peaks and probabilities. [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
- [GCC stormwater drawings via Reclaim Chennai](https://github.com/reclaimchennai/chennai-swd/tree/24d32e720368494b50b6fa617e5903a4d4a1aa46), previously derived reach chains. Check the source notices before any wider release.
