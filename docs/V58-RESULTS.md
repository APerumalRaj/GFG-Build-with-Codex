# CrisisRoute V5.8 · Should a planner trust the local correction?

**Private review · CR-15 · 29 December 2026 IST · main · application a8f8d5f**

**Keep both models in research.** On 196 days at Tharamani the local adjustment removed ten false flags but missed two more days with at least 25 mm of reported rain. Both models missed two of the three days with at least 65 mm. The evidence supports using CrisisRoute to rehearse plans and organize field checks. It cannot establish which roads will flood or which people should move.

## Two-minute review

1. Open **CrisisRoute-V5.8.html → Field checks → Pilot review → Tharamani rain**. Start with all periods. At a cost of four per miss, local adjustment saves two points. Move to five and the two fits tie. Move to six and the older fit leads by two. The classifications and failed checks stay fixed. Open August–September and inspect all three misses. The export includes every method, original cost and alternative cost.
2. Open **Drain survey → Select first three**. The three drawing endpoints cover 13 distinct upstream segments. Choose **All assumptions**. The list clears because the graph has changed. Select three again for 22, then zoom. The dashed links are hypotheses. Export a worksheet to see approximate positions, one chain per stop and blank verification fields.
3. In **Timed review → Planning trial**, run a practice pair and save it. Open **Pilot review → Planner records**. With permission to use the file, select it. Practice must be excluded and the real comparison must remain unknown.

## What the test actually measures

The target is a state gauge report of at least **25 mm**, using an assumed 24-hour window ending at 08:30 IST. A probability of at least 20% triggers further review in the experiment. The 65 mm band is an extra check for serious misses. These cutoffs describe the study. They do not define road passability, a warning or a school closure.

We used 245 archived ECMWF IFS forecasts, one per date from 1 May to 31 December 2025, and the Tharamani gauge. The selected forecast run began at 12 UTC two dates before each report. This provides 15 hours of nominal lead before the assumed interval begins. The forecast grid is displaced from the gauge. We cannot verify the original delivery times or whether these observations would have reached a planner on time. May and the gaps between test periods supplied history only.

The V5.7 comparison uses the exact same one-feature fit as before. The new method keeps its rainfall response and updates one offset using the most recent 60 calendar days of matched local errors, with a three-day delay, a 21-case minimum and a penalty against extreme changes. Only older pairs can enter each update. A seven-day delay tests the effect of slower reporting. No manual tuning occurred between blocks.

## Results on the same dates

There were **14 qualifying reports out of 196**. A rule that never flags a day would appear 92.9% correct while missing all 14. For this reason, start with detections, misses and review workload.

| Method | Caught | Missed | False flags | ≥65 mm missed | Recall | Precision | Brier error ↓ | Cost ↓ |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Forecast ≥25 mm | 3 | 11 | 5 | 3/3 | 21.4% | 37.5% | — | 49 |
| Repeat from three days earlier | 4 | 10 | 10 | 3/3 | 28.6% | 28.6% | — | 50 |
| Local frequency | 0 | 14 | 0 | 3/3 | 0% | — | 0.06681 | 56 |
| Frozen V5.7 | 10 | 4 | 33 | 2/3 | 71.4% | 23.3% | 0.05973 | 49 |
| Local correction | 8 | 6 | 23 | 2/3 | 57.1% | 25.8% | 0.05597 | 47 |
| Seven-day delay | 7 | 7 | 21 | 2/3 | 50.0% | 25.0% | 0.05688 | 49 |

Recall measures the share of qualifying reports caught. Precision measures how often a flag corresponded to a qualifying report. Brier error is the mean squared difference between a probability and the binary outcome. A dash means the quantity does not apply or has no denominator. Cost is four points per miss and one per false flag. It is an exercise preference with no measured monetary or safety value.

The local correction lowered pooled probability error by **6.3%** relative to the frozen fit, while reducing detection by **14.3 percentage points**. It raised no new true flags. It removed 12 flags, including two that were right. At a miss weight of five the ten avoided false flags exactly offset the two extra misses. Pooling is descriptive. Each period had to pass independently.

| Dates in 2025 | Days | Events / weeks with events | Frozen hits | Adjusted hits | False flags, frozen → adjusted | Brier, frozen → adjusted |
|---|---:|---:|---:|---:|---:|---:|
| 1 Jun–26 Jul | 56 | 1 / 1 | 1 | 0 | 5 → 2 | 0.02455 → 0.01873 |
| 5 Aug–29 Sep | 56 | 3 / 2 | 0 | 0 | 13 → 9 | 0.07539 → 0.06422 |
| 9 Oct–31 Dec | 84 | 10 / 4 | 9 | 8 | 15 → 12 | 0.07275 → 0.07529 |

All scheduled test dates were matched. The first two periods had too few events and the correction underperformed simple local frequency on probability error. In the third, the estimated 95% range for the gain against V5.7 ran from −0.00800 to +0.00206, spanning both harm and benefit. Its cost rose from 19 to 20. This period shares regional storms with earlier work. It is a stress test. Consecutive rainy days need not be separate storms.

Under the locked design each period required at least 85% coverage, ten events across at least three weeks, at least 10% lower Brier error than both frequency and the frozen fit, positive lower bounds for both comparisons and no worse cost, misses or high misses than the primary controls. We resampled paired seven-day groups 4,000 times per period. With so few groups these bounds are uncertain. **All three periods failed.** Retire these windows for model selection. No change to the simulator, live book or emergency guidance follows.

## Two checks on the measurements

**Time alignment.** The state resource title says daily and its description says hourly. Both stations have a single 08:30 timestamp on each of 546 dates in the source span. We compared the Meenambakkam state records with NOAA airport reports on 232 matching dates between 2 January and 23 August 2025. Same-day amounts agreed within 1 mm on 229 dates, compared with 180 for the previous date and 178 for the next date. Among 36 coded wet reports, agreement was 33, 4 and 6 respectively. Removing disputed accumulation condition 3 leaves 182 matches and **zero wet cases**. The clock is plausible. Neither the Tharamani accumulation window nor independent instruments have been certified.

**Nearby gauge.** After recording the results, we checked Meenambakkam separately. It also reached at least 25 mm on 11 of the 14 qualifying Tharamani days, including all three high days and both high misses. It does not follow that both gauges measured ≥65 mm. This helps prioritize review of the misses. It supplies no extra scored events, street labels or reasons to discard inconvenient cases.

## What a district team can do

**Plan a drainage inspection.** We reconciled 299 distinct junctions in the eligible drawing against the source. Only three of 188 eligible segments lead to a marked outlet under the documented direction rules. Testing all 67 additional assumptions together still connects only those three original segments. Three assumed links have their own outlet paths. Counting them as improvements to the original drawing would inflate coverage.

The original drawing has 120 unresolved endpoints covering 185 distinct segments. Start with **W177_F101**, where five unresolved segments converge upstream, then W177_F1 and W177_F11, with four each. Other locations tie. Ranking uses the count of unresolved segments, with IDs breaking ties. It gives priority for checking the drawing. It cannot rank danger or confirm a missing drain. Verify placement, direction, elevation reference, blockage and discharge before any hydraulic change. With every assumption enabled there are 108 endpoints. Adding their individual counts yields 190 because branches overlap. The worksheet counts each of the 185 only once.

**Compare decisions without assuming the authority is right.** The earlier exercise still has 3,056 unmatched simulated shelter requests at H+3 in a 120 mm six-hour storm. Clearing drains and adding a 500 L/s pump reduces that to 2,477 under those assumptions. The difference of 579 is a scenario comparison. It provides no evidence of lives saved, a specific official error or the right time to issue an order.

The new trial reviewer compares a worksheet with an assisted round by declared role and order, checking time, score, missed shortages, unsafe interpretations and unsupported restrictions. It recomputes summaries and excludes incomplete, practice, duplicate and inconsistent evidence. File checks cannot establish identity, genuine consent or independence. No real volunteer records or matched wet and full-day dry street observations were available. Human benefit and street prediction accuracy remain unknown.

## Boundaries and sources

The separate V5.7 public forecast retry failed with an HTTP error at 23:21 IST on 29 December. No issue receipt was created. The separate V5.5 target day of 30 December remains unscored until after that day closes in IST and suitable evidence exists. No private service change, alert, publication or live deployment was attempted.

The source archive includes the frozen plan in docs/V58-PROTOCOL.md, replay steps in docs/V58-REVIEW.md and input identities in scripts/sources58.json. See [NWDP Tamil Nadu SW GW](https://nwdp.nwic.gov.in/en/dataset/rainfall-manual-daily-tamilnadu/resource/973b5220-5327-4a90-a276-2ce0904f5674), [NOAA airport reports](https://noaa-global-hourly-pds.s3.amazonaws.com/2025/43279099999.csv), [Open-Meteo Single Runs](https://open-meteo.com/en/docs/single-runs-api) using ECMWF IFS under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/), [GCC-derived drawings](https://github.com/reclaimchennai/chennai-swd/tree/24d32e720368494b50b6fa617e5903a4d4a1aa46/as_drawn/geojson) and [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). NWDP labels its resource Other (Non-Commercial). Review rights to use derived results in a public prize entry before distributing. Raw data and trial files are excluded.

## Release verification and competition position

The local application at **a8f8d5f** passed **70 Python tests, 190 TypeScript tests and 70 Chromium workflows**. These 330 checks include the old exercises, the five new pilot workflows, keyboard and export checks, file rejection, and layouts at eight emulated widths from 320 to 1,440 pixels. A screenshot exposed an icon-sized drain map that an overflow test alone missed. New width and height assertions caught it before the fix and passed afterwards. A separate forward trace agreed on 29,254 endpoint checks across 258 versions of the same graph. An altered results file with missing errors was rejected.

The HTML contains 2,698,129 bytes. Its SHA-256 is `8a360a7c482dd7ac2e0d7ef7d431078f9b3f412c1cd558799f542d6d3bb62ca6`. The first packaging check caught outdated source credits. The replacement includes the new attribution and a check against all five source notice files. The application code is byte-identical. See notice-diff.log for that comparison, release.json for the final packaging revision, final.log for the full run, clean.log for the extracted package build, reproduce.log for numerical replay and bundle.log for the history check. No raw station files are bundled. The private evidence supplement includes earlier hosting configuration in Git history. **Keep it private.** Use ab96535 as the V5.7 rollback.

| Internal review | V5.7 | V5.8 | Conditional only |
|---|---:|---:|---:|
| Lifecycle / 30 | 27 | 27 | 28 |
| Codex capability / 25 | 24 | 24 | 24 |
| Model and reasoning effort / 20 | 6 | 6 | 14 |
| Engineering / 15 | 13 | 13 | 14 |
| Problem and originality / 10 | 8 | 8 | 9 |
| **Total / 100** | **78** | **78** | **89** |

This is a separate-pass self-review. There is **no official score and no verified 90+ result**. Developer model, reasoning effort and task usage were unavailable. No switch was verified. The evidence records actual commands, partial visible exchanges and test results. All credit for past developer configuration remains as before. The 89 scenario assumes substantial new evidence. The internal assessment adds no marks solely for added features or tests.

**Ready for private review. Submission and operational use remain blocked.** For the 4 January 2027 personal target, first confirm the workshop window and source permissions. Record the actual visible development configuration for remaining work, complete a reviewed evidence pack and obtain authorization for a public-safe repository and hosted CI. The fastest useful product check is a consented, counterbalanced trial with actual planners. Resolve measurement intervals and collect independently verified street and outlet observations before training a new candidate on fresh dates.
