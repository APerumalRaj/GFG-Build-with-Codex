# CrisisRoute V5.5 · Can we catch the first rise?

29 December 2026 IST · Private offline review · CR-12

**Keep the new prediction rules experimental.** They detected many continuing rises during two storms but missed most first rises. In the latest 50-day test, the advance weather rule missed all three qualifying events. None of the new methods feeds the map, route selection, shelter allocation or public advice.

## What a collector can learn from the exercise

The original Velachery simulator still compares road access and shelter shortages under different assumptions. V5.5 adds a way to inspect the evidence behind a possible early warning. It separates three questions.

1. **Did storage rise?** Compare the forecast with the next daily water board report.
2. **Did the reservoir surface rise?** Inspect the measured change in feet, where available.
3. **Was there water on a particular street?** That needs a measurement at the street. The new field form checks agreement between observations. It does not transfer a reservoir reading to a neighbourhood.

V5.4 measured average error at six instruments. Its MGR Canal result remains intact. Those instrument scales and the heights of nearby roads have no verified common reference in the supplied records. This release uses four named Chennai reservoirs to test rapid increases in known units. **There is no measured percentage improvement over V5.4 for street flooding.**

## Two-minute review

1. Open **CrisisRoute-V5.5.html** in a modern browser. Select **Field checks → Rapid rises**. The first view shows the December 2022 storm. The model caught 13 of 16 rises, including only one of four first rises.
2. Choose **14–21 Oct 2024** and **Puzhal**. On 16 October, the model gave a 10.6% probability, below its 21% decision threshold. Storage rose by 281 million cubic feet and measured water height rose 1.57 feet. Compare the local rain rule on that day, then check its other misses and false flags.
3. Switch to **All four reservoirs**, then **26 Nov–20 Dec 2026**. Examine the missed rise, false flags, exclusions and the severity section. Download **Export study results** for all groups and methods. The exported report excludes manual readings.
4. Open **Street measurement** only with an appropriate survey. Enter simultaneous road and water elevations above one reference, independent measured depth and uncertainty per reading. The optional outlet check uses measured downstream water and surveyed floor and top elevations. It can compare measured flow with verified design capacity. All measurements clear on leaving the form. No data is sent or saved.
5. Return to **Simulation** for the separate planning exercise. V5.5 has no automatic street predictions, safety recommendations or new deployment.

## What was measured

A study event is a gain of at least 1% of the specified reference storage on the next dated report. A first rise follows a day below that threshold. A severe gain reaches 3%. These are research choices. Reporting time, release schedules, changing capacity, diversions and transfers can affect the result. A reservoir-day is one site on one date. Several days and sites can describe the same storm.

| Held-out target dates | Method under test | Scored / possible | Rises caught | First rises caught | Misses | False flags |
|---|---|---:|---:|---:|---:|---:|
| 2014 and 2016 | Rain + storage | 2,758 / 2,892 | 19 / 54 | 5 / 36 | 35 | 74 |
| 2018 to 3 Dec 2020 | Rain + storage | 3,925 / 4,224 | 114 / 150 | 20 / 44 | 36 | 129 |
| 7–14 Dec 2022 | Rain + storage | 32 / 32 | 13 / 16 | 1 / 4 | 3 | 5 |
| 14–21 Oct 2024 | Rain + storage | 32 / 32 | 8 / 11 | 2 / 5 | 3 | 11 |
| 6–17 Nov 2021 | Rain + flow rule | 48 / 48 | 7 / 14 | 2 / 9 | 7 | 13 |
| 16–27 Nov 2022 | Rain + flow rule | 48 / 48 | 11 / 14 | 0 / 3 | 3 | 3 |
| 1–25 Nov 2026 | Model + room + forecast | 96 / 100 | 0 / 2 | 0 / 2 | 2 | 11 |
| 26 Nov–20 Dec 2026 | Model + room + forecast | 92 / 100 | 0 / 1 | 0 / 1 | 1 | 2 |

**7,031 of 7,476 possible site-days scored.** The archive excluded 433 pairs with incomplete or ambiguous inputs, including storage zeros that may represent missing data. Three dates with negative hourly forecast values excluded a further 12 pairs. The eight windows are retired. The different rules and sampling frames should not be pooled into a single accuracy claim.

### First test · What rain added

Training used 9,164 site-days in 2004–2010. Calibration used 4,193 in 2011–2013. The model uses four daily gauges, recent changes in storage and seasonal patterns. The same model without rainfall isolates the value of gauges. Lower Brier error means probabilities were closer to the binary outcomes.

| Archive test | Seasonal rate | Model without rain | Rain + storage | 95% interval for gain from rain |
|---|---:|---:|---:|---:|
| 2014 and 2016 | 0.02909 | 0.01946 | 0.01894 | −0.00052 to +0.00161 |
| 2018 to 3 Dec 2020 | 0.03558 | 0.01998 | 0.02019 | −0.00162 to +0.00119 |

The model beat seasonal frequency. Both intervals against the model without rain include zero. In the two archives the rain model caught 25 of 80 first rises. It produced 203 false flags, compared with 79 for repeating yesterday. Even counting a miss as five times as costly as a false flag, the model’s total cost was higher in both archive tests. In the two selected storms the model caught 21 of 27 gains, with 16 false flags. Against the separate half-foot height threshold it caught 12 of 15 rises with 25 false flags. These thresholds measure different outcomes.

### Second test · What changed after investigating misses

The largest missed storm gains at Puzhal followed 42 and 31 mm of local rain. A simpler rule checked for storage space and either 25 mm of local rain or a continuing rise supported by net flow. We locked it before opening two unused November windows. Because this design followed inspection of 2024 failures, the earlier November tests are retrospective. The rule caught two of 12 first rises, compared with four for the original model. It did not earn promotion.

### Third test · What advance forecasts added

A later comparison used archived GFS and ECMWF hourly rainfall guidance for a shared Chennai grid point. Room means the reference storage could accommodate a 1% gain. Forecast values were drawn at a 48-hour offset before each valid hour. The 24-hour totals used an assumed morning boundary. The exact bulletin receipt time is unknown. The highest usable mean total was 15.86 mm, so the 25 mm forecast rule never added a flag. With three events in 188 pairs, always predicting no rise would appear 98.4% correct while missing every rise. That is why the review highlights misses, first rises and false flags.

## What would change the decision

- Obtain a sequence of dated local forecasts, receipt times, catchment-specific rainfall and verified releases or transfers before the next trial. Save the prediction before the observation becomes available. Do not adjust the thresholds on these cases.
- For the actual road question, obtain verified sensor units, a surveyed reference elevation, a documented drainage path and paired wet and dry observations from the same checkpoints. An outlet below water can still discharge. A submerged outlet alone does not establish backflow. No new street observations were available.
- Use the existing independent reviewer exercise to measure planning time, correct shortage identification and misinterpretation of uncertainty. The prototype has no demonstrated field benefit yet.

## Verification and release

The public water board page was empty at the 08:22 IST check on 29 December. CrisisRoute correctly abstained. At **13:13 IST** the dated records were available. The frozen rain-plus-storage model then recorded four research predictions for the **30 December 2026** report, with source hashes and unchanged parameters. Recalculation from the four prior pages matched. Early scoring was rejected. **Outcome pending** until 31 December IST or later, when the target report can be checked. This single receipt is separate from the owner-only Velachery forecast book. That service was untouched. No street warning or automatic follow-up was issued.

Application f01fa39 passed **157 TypeScript tests, 47 Python tests and 55 Chromium workflows**. All 32 packaged data identities passed. The second calculation in scripts/reference55.py at 1fdd600 matched 7,031 cases and 348 detailed traces. The replay regenerated fitted parameters and results byte for byte. A deliberately altered score was rejected. A second implementation using the same sources verifies arithmetic only.

Source documents include docs/V55-PROTOCOL.md, docs/V55-SECOND.md, docs/V55-FORECAST.md and docs/V55-REVIEW.md. See data/flow/SOURCES.md for permissions, versions and attribution. Public sources include [Chennai Water Management v5](https://www.kaggle.com/datasets/sudalairajkumar/chennai-water-management), [CMWSSB daily reports](https://cmwssb.tn.gov.in/lake-level?date=16-10-2024) and [Open-Meteo Previous Runs](https://open-meteo.com/en/docs/previous-runs-api). Raw archives and private evidence are excluded from the portable source.

The internal evidence estimate remains **78/100**. The previously estimated conditional 89 and the 90+ target remain unverified. Exact developer model and effort selection, complete transcripts, independent user testing, publication clearance, public Git history, hosted CI and eligibility confirmation remain open. Keep 4 January 2027 as the owner’s submission target. Keep the private evidence supplement separate from any public submission.

HTML SHA-256 `abfb930a592aed0bec02e076a4b2ad9fa571bb9960e79e8e1f5c641dfa87ec21`. Rollback to V5.4 at dd1ff57.
