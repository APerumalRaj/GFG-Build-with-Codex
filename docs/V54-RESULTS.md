# CrisisRoute V5.4 · Predictive accuracy review

29 December 2026 IST · CR-11 · Offline owner review

**We measured a repeatable improvement at MGR Canal.** Across two later historical periods, V5.4 reduced the mean absolute error of tomorrow’s instrument reading by **33.6% and 28.9%** compared with keeping the latest reading. Only this site passed the research screen in both periods. This result cannot tell a collector which streets will flood, how deep the water will be or which route is safe.

## What the numbers mean

If an instrument reads a certain value at 11:00 IST, the simplest prediction is that tomorrow’s 11:00 reading will be the same. V5.3’s experimental weather regression often did substantially worse than this simple approach. V5.4 checks whether a typical value from several recent readings works better. Each site uses a rule selected before the test results were opened.

| Same historical cases | Lower error with V5.4 | Tied | Higher error with V5.4 |
|---|---:|---:|---:|
| V5.3 weather regression | 11 | 0 | 0 |
| V5.3 level-only regression | 11 | 0 | 0 |
| Latest reading | 5 | 5 | 1 |
| Simple seven-day median | 6 | 2 | 3 |

Each comparison represents one instrument over one period. There are 11 scorable comparisons out of 12. An 11–0 result against the old regression cannot be interpreted as 100% accuracy. The latest reading is a stronger benchmark. Different sensors have unconfirmed scales, so this review does not average their errors.

## Two-minute walkthrough

1. Open CrisisRoute-V5.4.html in a modern browser. Select **Field checks → Next-day accuracy**. No login or internet connection is required for this view.
2. Start with **MGR Canal** and switch periods. Read both comparison figures. Change **All paired days** to **Large changes** and inspect how few cases remain. Expand the error details to check the largest miss.
3. Select **Padi Kuppam Canal**, the first period and **All paired days**. V5.4 was 4.0% worse than the latest reading. Open **Ambattur Lake** in the later period to see how missing evidence is handled.
4. **Try a reading** accepts a dated set of measurements from one instrument. Supply readings at 10:00 and 11:00 IST, plus any available intermediate values or recent days requested. Blank means missing. The estimate is temporary. **Export results** saves the historical study only. No form readings enter the forecast book.
5. For a separate access rehearsal, use **Drain stress test** at H+4. In the existing exercise, a restricted outlet can leave 750 places available with zero eligible assignments under the travel limit. This scenario is independent of the instrument study.

## How V5.4 chooses a rule

- **MGR and Padi Kuppam canals** use the median of at least three valid quarter-hour readings in the hour ending at 11:00. This can reduce sensitivity to a single erratic reading.
- **Korattur Lake** uses a median of at least four available 11:00 readings over seven days.
- **Ambattur Lake, Ganesapuram and Villivakkam subways** retain the latest reading. The first two did best with this approach during training. A proposed change at Villivakkam failed calibration.
- The midpoint of the two medians was also tested. No site selected it. With insufficient optional history, the calculator falls back to the latest reading. Missing required readings, invalid sentinels or an issue time in the future prevent calculation. A zero or a flat series prompts review.

Training covered 26 February–6 April 2026 with 215 pairs. A later calibration check used 147 pairs from 11 April–8 May. The selected rule needed at least 5% lower calibration error with no increase on changed readings to replace the latest reading. The frozen choice uses only information through the issue time on each new date. Raw archive receipt times are unverified. This is retrospective research.

## Full comparison

A covers 15 May–25 June 2026. B covers 3 July–17 August 2026. Error is the mean absolute difference from the later observed instrument reading. Lower is better within each row. The last column compares V5.4 against the latest reading.

| Instrument | Period | Pairs | Latest | V5.3 with rain | 7-day median | V5.4 | V5.4 error vs latest |
|---|---|---:|---:|---:|---:|---:|---|
| Ambattur Lake | A | 28 | 0.27714 | 0.51732 | 0.49268 | 0.27714 | Tied |
| Ambattur Lake | B | 0 | — | — | — | — | Unavailable |
| Ganesapuram Subway | A | 42 | 0.39310 | 1.85056 | 0.43381 | 0.39310 | Tied |
| Ganesapuram Subway | B | 31 | 0.26742 | 1.70282 | 0.36452 | 0.26742 | Tied |
| Korattur Lake | A | 35 | 0.06057 | 0.08430 | 0.04714 | 0.04714 | 22.2% lower |
| Korattur Lake | B | 36 | 0.08361 | 0.09973 | 0.07250 | 0.07250 | 13.3% lower |
| MGR Canal | A | 42 | 0.12262 | 0.53064 | 0.08405 | 0.08143 | 33.6% lower |
| MGR Canal | B | 46 | 0.09630 | 0.55748 | 0.08022 | 0.06848 | 28.9% lower |
| Padi Kuppam Canal | A | 37 | 0.02703 | 0.08862 | 0.02676 | 0.02811 | 4.0% higher |
| Padi Kuppam Canal | B | 46 | 0.02739 | 0.09913 | 0.02370 | 0.02696 | 1.6% lower |
| Villivakkam Subway | A | 37 | 0.00676 | 0.18118 | 0.00703 | 0.00676 | Tied |
| Villivakkam Subway | B | 39 | 0.00974 | 0.21285 | 0.00872 | 0.00974 | Tied |

**419 of 528 possible cases were paired.** There were 96 unusable starting readings and 13 missing targets after that check. No additional cases were lost to weather. There were 324 changed readings. The 400 cases with nonzero endpoints gave the same counts of wins, ties and losses against both main references. No missing report was assigned a dry condition.

## What could still go wrong?

**Uncertainty.** The reported 95% intervals use 4,000 paired weekly resamples. At MGR, the reductions versus the latest reading ranged from 0.01786 to 0.06476 in A and 0.00304 to 0.05256 in B. Both are above zero. Korattur’s intervals included zero in both periods. The intervals use few blocks, have no adjustment for testing several sites and do not establish independent storm performance.

**Worst cases.** The largest MGR misses stayed at 0.25 and 0.30, equal to the latest-reading benchmark. MGR had only six and three large changes in the two periods. Across all sites, the large-change subset had 86 pairs. V5.4 worsened versus V5.3 with rain on three of nine scorable comparisons in that subset. These were Ganesapuram in B and Padi Kuppam in both periods. The subset uses nonzero absolute changes at or above each training series’ 90th percentile. This threshold has no public safety interpretation.

**Rain and field evidence.** Six point queries returned a single shared pair of GFS and ECMWF regional forecasts. Only 29 pairs had a mean forecast of at least 5 mm. The linked gauge archive ended before the new periods. Neither the weather inputs nor the level readings establish measured road depth. Datum, sensor health, timing and the link between instrument and road remain unverified.

**Research decision.** The protocol requires enough observations, at least 10% lower error than both main references, positive interval lower bounds and no worsening on changed days in both periods. MGR met those requirements. Continue it as a candidate for prospective monitoring only. Preserve every negative result. Keep all six estimates separate from street forecasts, routing, resource allocation and alerts.

## Evidence and next test

The study was predeclared in bae0e8d. The calibration lock is 775cb6c and retired scores are at 9b8d321. A second parser at 36c9c7b reproduced counts, calendar alignment, mean errors, tails and intervals. The browser calculator agreed on all 419 estimates. A deliberately altered score in a disposable copy was rejected even after updating the input manifest. The study uses eight pinned source files. See docs/V54-PROTOCOL.md, docs/V54-REVIEW.md, scripts/sources54.json and data/flow/SOURCES.md in the source archive.

The next useful test is to lock new predictions before future observations arrive and compare them against independently confirmed wet and dry checkpoint reports. Get the instrument’s units and reference elevation verified. Confirm actual road status independently. Keep unobserved conditions unknown. Do not reuse these periods as new evidence.

Offline HTML SHA-256 is `f9ddddef8931fe439ac10cd6778374266b8b99a12aea7c710482d5c2882df111`.

## Software and hackathon evidence

Application commit 670922b passed 145 TypeScript tests, 36 Python tests and 51 Chromium workflows. Both new views were tested from 320 to 1440 pixels, including keyboard access, error handling, privacy and 60 station–period–filter combinations. The original mobile test only covered the calculator. It was expanded after review. The proof for the packaged release is in the private evidence supplement. The V5.3 release at 63bab53 is retained for rollback.

The developer estimate remains **78/100** with conditional potential of 89. Neither is an official score. Exact Codex model selection, effort setting and scoped token usage were unavailable. No public push, live deployment, owner service access or alert took place. Eligibility, redistribution clearance, genuine hosted CI and an independent timed planning exercise remain open. The target of 4 January 2027 is subject to eligibility confirmation. Keep the private supplement separate from any public release.
