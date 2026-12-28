# CrisisRoute V5.3 · Review for the owner

**Decision on 28 December 2026 IST** · Ready for offline planning exercises. No model qualified for operational use. Do not use this prototype for emergency navigation, dispatch or alerts.

V5.3 answers two separate questions. In the Velachery rehearsal, restricting drainage can cut off access before a shelter loses all its capacity. In a separate study of six Chennai instruments, forecast rain usually made the next-day estimate worse. The model remains experimental. The existing forecast book, predictions and live service are unchanged.

## A two-minute review

1. Open CrisisRoute-V5.3.html. Keep the default 120 mm over six hours. Choose **Field checks → Drain stress test** at H+3. Select **Map restriction** and inspect the list of changed roads. Grey lines were excluded in both cases. Orange lines indicate additional exclusions. Dashed green lines indicate removed exclusions. No line verifies a safe route.
2. Change **Simulation** to H+4 and return to the comparison. Ask whether a centre with spare capacity can actually be reached. Confirm access and shelter status independently before using a real plan.
3. Open **Sensor study → Ganesapuram**. Compare all pairs in the later period with **Gauge ≥25 mm**. Then select the first period. See why reporting only the 14.9% average gain would be misleading.
4. Open **Street reports**. Inspect the empty collection sheet and the checks below. The preview can assess evidence quality without a stored forecast. Scoring needs an original issue in this copy. There is no need to create a sample record.

## What changed for a district team

The drainage comparison holds rainfall, pump, road graph, travel rules and the shelter requests in each area fixed within each hour. It runs the network again at a lower outlet availability, then with the same restriction and hypothetical clearance in Vijaynagar from the start. Changing outlet availability affects both background removal and marked exits. Full-section flow uses assumed roughness and mapped geometry. A 20% setting is a stress assumption. It has no measured correspondence to a lake elevation.

| Hour | Outlet availability | Local blockage | Excluded segments | Shelter requests | Places available | Matched | Shortfall |
|---|---:|---:|---:|---:|---:|---:|---:|
| H+3 | 70% | 45% | 308 | 3,836 | 990 | 990 | 2,846 |
| H+3 | 20% | 45% | 340 | 3,836 | 990 | 990 | 2,846 |
| H+3 | 20% | 0% | 341 | 3,836 | 990 | 990 | 2,846 |
| H+4 | 70% | 45% | 941 | 11,100 | 990 | 220 | 10,880 |
| H+4 | 20% | 45% | 1,048 | 11,100 | 750 | 0 | 11,100 |
| H+4 | 20% | 0% | 1,042 | 11,100 | 750 | 0 | 11,100 |

**At H+3**, all 990 places fill even after 32 extra segments are excluded. Halving assumed places gives 3,341 unmatched requests in all three cases. Clearing the local blockage lowers stored water by about 477 m³ relative to the restricted case, yet one more segment is excluded. A lower total volume does not guarantee better network access.

**At H+4**, 750 places remain under the restriction, yet no assignment satisfies this exercise’s routing rules and 25-minute limit. The default case places 220 people. This is a reason to check alternate access, site availability and the travel-time assumption in a drill. These are simulated requests and segment counts. No actual evacuation, shelter capacity, road closure or intervention benefit has been established. Each hour is a separate snapshot with its own demand. Do not add the rows together.

The supplementary review covered 36 configurations across six hours, three drainage assumptions and two capacity levels. Demand by area, volume, allocation bounds and map counts reconciled. Maximum absolute water balance residual was under 0.000001 m³. This is an accounting check. The real drain connectivity, actual blockage, tailwater and pipe performance are still uncertain.

## Did rainfall improve predictions?

We froze the protocol at 669a234 and parameters at 9d61350 before scoring. Each 11:00 IST estimate targets the same instrument at 11:00 the next day. The reference holds the latest reading constant. The second method fits recent level and one-hour change. The third adds two forecast rainfall totals and an hourly peak. Each fit used 16–30 eligible training dates from 15 September to 25 October 2025. No parameters changed after scoring.

**491 of 618 possible site-days** could be paired. Missing or unusable starting observations excluded 109 cases. Another 18 lacked the later reading. The remaining cases included 368 changes and 123 unchanged readings. This is 79.4% coverage. Coverage is separate from predictive accuracy.

**The weather model lost to no change in 11 of 12 comparisons.** The single better average came from Ganesapuram in period B. Its error fell from 0.01148 to 0.00977. The paired 95% interval for the reduction ranged from −0.00090 to +0.00361 across nine weekly blocks, including zero. On its five ≥25 mm dates, error rose from 0.01000 to 0.01352. In period A the model was 16.8% worse overall. No site qualified. The earlier V5.2 tests used different outcomes and cannot establish a rising or falling trend against this test.

### Results on the same cases

A covers 3–23 November 2025. B covers 28 November 2025 through 17 February 2026. The final three columns show mean absolute errors in each instrument’s native units. Compare within a row. Lower is better. Gauge counts use the date label of a nearby gauge.

| Period | Instrument | Pairs | Changed | ≥25 mm | No change | Level history | History + rain |
|---|---|---:|---:|---:|---:|---:|---:|
| A | Ambattur | 7 | 5 | 2 | 0.12714 | 0.11723 | 0.16475 |
| A | Ganesapuram | 21 | 10 | 1 | 0.01286 | 0.01460 | 0.01501 |
| A | Korattur | 21 | 18 | 4 | 0.05333 | 0.05241 | 0.07656 |
| A | MGR | 21 | 18 | 1 | 0.09333 | 0.14095 | 0.14446 |
| A | Padi Kuppam | 18 | 17 | 1 | 0.02778 | 0.04296 | 0.07849 |
| A | Villivakkam | 21 | 9 | 1 | 0.00667 | 0.01793 | 0.13882 |
| B | Ambattur | 27 | 23 | 1 | 0.04815 | 0.05916 | 0.13953 |
| B | Ganesapuram | 54 | 38 | 5 | 0.01148 | 0.01107 | 0.00977 |
| B | Korattur | 82 | 72 | 4 | 0.06463 | 0.06181 | 0.09709 |
| B | MGR | 64 | 54 | 3 | 0.11969 | 0.14295 | 0.45663 |
| B | Padi Kuppam | 73 | 63 | 5 | 0.03863 | 0.07850 | 0.12809 |
| B | Villivakkam | 82 | 41 | 5 | 0.00805 | 0.01796 | 0.20322 |

The Villivakkam result warrants particular caution. The period B baseline was 0.00805 against 0.20322 with rain. The instrument’s sign, reference height and calibration are unknown. These figures cannot measure road depth. Even a large relative error may arise from a nearly constant reference.

### Limits of the evidence

- The six Open-Meteo requests returned one shared regional forecast series for the two weather models. Previous-day hourly estimates allow a retrospective test. They do not prove original issue-time delivery.
- Four rain gauges were 0.73–4.73 km from their matched instruments. Rain cutoffs and catchment boundaries were uncertain. Gauge entries served only as context. The ≥25 mm count drops from 33 to 31 when matching the previous date instead.
- Only two of five regional rain groups had complete three-day margins. The late-November event failed that check. These cases may share storms. They cannot validate independent storm performance or street flooding.
- A second solver reproduced all 36 error comparisons across sites, periods and subsets. It shared the input parser. At least one predictor was outside its training range on 155 of 491 pairs. This warrants checking sensor stability and training coverage before trying more variables.
- Both test periods have now been used. Re-running them checks arithmetic only. A new predictive claim needs fresh observations and a predeclared comparison.

## What to record next

For each of the eight Velachery checkpoints, capture an authorized, anonymous, timed record against a fixed marker. Keep the original evidence and its identifier private. Review a completed IST day. A positive measured depth can support a wet finding. A dry finding needs a measured zero and reliable coverage of the whole day. Leave isolated zeros, unavailable information and unverified conditions unknown. Road status is a separate observation. Never enter unsafe areas to collect readings.

The form and CSV can include rain, drain capacity, blockage, local stage, outlet stage and a shared reference elevation. These measurements provide context. They never recalibrate a forecast automatically. Duplicate, conflicting, withdrawn, unpaired and unconfirmed rows are held or rejected. Eligible rows compare the two original probabilities using Brier loss and a 50% decision cutoff. The preview cannot authenticate a human source. It clears on leaving the tab and exports aggregate totals only. No confirmed street measurements were supplied for this release.

## Build, review and release

Application commit **6722c44** follows V5.2 baseline **eb2ba6e**. The release commit is recorded in the private bundle and release.json. Node 24.24.0, Python 3.12.16 and Chromium were used locally. The application passed 135 TypeScript tests, 26 Python tests and 46 browser workflows. All three new views were checked at seven viewport widths from 320 to 1,280 pixels. The original full suite includes mock weather and synthetic observation fixtures. No live forecast writes, alerts, access changes or deployment took place.

The first form test could not locate the exact Coverage label. Explicit accessible names fixed it. Visual review found map colours inconsistent with the legend. A new assertion reproduced the failure, then passed after correcting the path colours and widths. The chart now places the high-rain result next to the overall result. The evidence supplement retains earlier failures and follow-up logs. The offline HTML SHA-256 is `ca861b2c5c6a21e12e67f3df95f5ac1a770b2fd11466c967789a94e7c574b993`.

Source includes the protocol, model, results, ten source fingerprints, data attribution and reproducibility commands in docs/V53-REVIEW.md. Raw station records and private reports are omitted. The private evidence ZIP contains Git history and local receipts. Keep it separate from a public release. For rollback, retain the original V5.2 HTML and its separate local log.

**Competition readiness** · The developer estimate remains 78/100. No official result is available. Exact Codex selector, effort and task token usage were unavailable. The next priority is a prospective comparison against verified wet and dry observations, followed by a timed independent planning trial. Confirm public redistribution terms, workshop eligibility, repository release and hosted checks before submission. The owner’s target is 4 January 2027.
