# CrisisRoute V5.2 · What the evidence supports

**CR-09 · Owner review · 28 December 2026 IST**

**Fictional exercise only. Do not use for emergency navigation.**

The new Accuracy lab measures how often CrisisRoute misses rain and reported locations. It also compares saved forecasts with later, attributed checkpoint outcomes. **Street-level flood prediction remains unverified.** We kept the existing exercise, routing, forecast book and operational settings unchanged. No live service was queried or updated for this release.

The most useful finding is how easily a headline number can mislead. A rule that never flags a 25 mm day would be right on 2,386 of 2,500 days, or 95.44%. It misses all 114 days the team needs to know about. Read the missed events and false alarms first.

## Two-minute walkthrough

1. Open the standalone HTML in a browser and select **Accuracy lab → Airport rain**. Switch between **20% cutoff** and **50% cutoff**. Compare detected rain, misses and false alarms on the same windows. Select June–September to see when the simpler rule caught more rain.
2. Open **Tharamani gauge**. Look at the missed days with at least 65 mm and expand **Calibration, error counts and data coverage** to see annual totals and whether predicted probabilities matched the observed frequency.
3. Open **Street checks**. Compare **Exact cell** with **One-cell margin**. Select a numbered report to locate a miss. Compare **Storm model** with **Lowest terrain** at the same initial inspection budget.
4. Open **Field evidence**. A fresh local copy may have no history. It cannot read the owner-only hosted book. Use **Export all results** for a private text summary with aggregate scores, no checkpoint references or dates from the book.
5. Return to **Simulation** for planning exercises or **Decision review** to inspect a previously documented disagreement. The new experiments do not change the routes or judge the causal effect of an official action.

## What the tests found

### 1. Rain reported at Chennai airport

The target was a current rain code at VOMM in a six-hour IST window. We required all twelve half-hour reports and both complete weather forecasts. We used 35,050 IEM reports in the source archive for 2024 and 2025. GFS and ECMWF forecasts were requested near Velachery. The model grid points differ from the airport. A code indicates reported rain and carries no flood depth information.

The 2024 training period yielded 1,229 complete windows including 111 positives. It excluded 133 windows with unavailable or invalid forecast pairs and 90 more with incomplete reports. The development period through 29 May 2025 yielded 540 windows including 16 positives. Calendar gaps separate the periods. We froze the coefficients and two cutoffs before scoring the remaining months. Of 852 possible test windows, 85 lacked complete reports. We evaluated 767, including 101 rainy windows.

| Held-out 2025 windows | Method | Detected | Missed | False alarms | Brier loss |
|---|---|---:|---:|---:|---:|
| Jun–Sep · 443 | Weather + season, 20% | 18 | 20 | 42 | 0.06882 |
| Jun–Sep · 443 | Grouped forecasts, 20% | 21 | 17 | 46 | 0.07219 |
| Oct–30 Dec · 324 | Weather + season, 20% | 47 | 16 | 45 | 0.10905 |
| Oct–30 Dec · 324 | Grouped forecasts, 20% | 43 | 20 | 43 | 0.11246 |
| Both · 767 | Weather + season, 20% | 65 | 36 | 87 | 0.08582 |
| Both · 767 | Grouped forecasts, 20% | 64 | 37 | 89 | 0.08920 |
| Both · 767 | Weather + season, 50% | 31 | 70 | 17 | 0.08582 |
| Both · 767 | Grouped forecasts, 50% | 26 | 75 | 16 | 0.08920 |

**Interpretation.** At the 20% screen, recall was 65/101 or 64.4%. Precision was 65/152 or 42.8%. Lowering the cutoff from 50% detected 34 more rainy windows and produced 70 more false alarms. The probabilities stayed the same, so their Brier loss did too. A miss counted as four checks only for this illustrative comparison. The experimental model had a higher cost than the grouped reference in the first period, 122 vs 114.

The Brier reduction estimates were 0.00337 and 0.00341. The respective paired 95% intervals were −0.00427 to 0.00991 and −0.00599 to 0.01540. Both include zero. The model failed the predeclared internal criteria. It has no proven advantage over the grouped reference. V5.1 used a different 2026 period and training distribution. Comparing those 44 misses directly to this 2025 sample would give a misleading version-to-version improvement.

### 2. Tharamani daily rainfall

The station archive spans 1988 through 2019. We identified identical Nungambakkam and Mylapore values in 1988–1991 and quarantined those years before opening the test periods. The reason for the duplication remains unknown. Days depend on the archive date label. Exact gauge boundaries, upstream infilling and instrument quality await verification.

Training used 4,645 days from 1992–2004. Cutoff selection used 1,786 days from 2006–2010. We excluded years involved in previous studies, the first eight days of each year and incomplete records. Inputs stop two days before the target date. The five-station method uses Tharamani, Meenambakkam, Nungambakkam, Mylapore and Tambaram.

| 25 mm daily screen | Detected of 114 | Missed | False alarms | Missed of 24 days ≥65 mm |
|---|---:|---:|---:|---:|
| Five stations | 18 | 96 | 84 | 19 |
| Tharamani alone | 12 | 102 | 49 | 21 |
| Repeat the reading category from two days earlier | 17 | 97 | 96 | 20 |
| Monthly rate at its selected cutoff | 0 | 114 | 0 | 24 |

The five-station screen detected 12/72 in 2011–2014 and 6/42 in 2016, 2018 and 2019. Its probability loss improved on the monthly frequency by only 0.00036 and 0.00074, with both intervals including zero. **Do not use it to trigger a response.** Station history alone supplied too little warning for this task.

Both rainfall studies used an internal rule fixed before examining their test scores. The Brier reduction had to reach 0.02 in each period with a positive lower confidence bound and no extra misses or higher cost. Neither model qualified. The intervals use 2,000 resamples of paired calendar blocks, seven days for the airport and fourteen for the gauges. Consecutive windows can come from one storm. No further tuning on these cases will count as new evidence.

### 3. Velachery street reports

We compared three fixed inspection lists against three eligible 2021–25 municipal street-report cells. Each began with 379 of 1,898 land cells. The storm screen uses the standard hypothetical 120 mm six-hour exercise, a 48-hour peak and the as-drawn network. We did not reconstruct the rain for each reported event.

| Inspection rule | Exact reports covered | Reports with one-cell margin | Land covered with margin |
|---|---:|---:|---:|
| Storm model | 0/3 | 2/3 | 1,419 of 1,898 · 74.8% |
| Lowest terrain | 0/3 | 1/3 | 602 of 1,898 · 31.7% |
| No background removal | 0/3 | 2/3 | 1,411 of 1,898 · 74.3% |

Adding the margin counts all adjacent land cells, including diagonals. The terrain screen had 22 tied boundary cells and selected 11 by ID. The default and zero-background screens each had a single boundary cell. Three approximate locations cannot rank the methods reliably. The inventory contains positive reports only. No false-alarm rate or safe street can be inferred. The street and gauge records describe different years.

### 4. Prospective checkpoint evidence

The comparison uses the original and adaptive probabilities recorded at issue. The illustrative comparison cutoff is 50%. Only a completed Indian calendar day with an attributed field or official checkpoint outcome qualifies. Withdrawals and missing evidence remain unknown. Corrections affect the outcome, preserving each original forecast. Weather estimates, gauge-only entries and unattributed values cannot count as field confirmations. The reference format is checked. Authenticity and full-day coverage still require independent review.

A browser test used synthetic forecasts and amendments, checked the original issue after withdrawal and verified that the export omitted evidence identifiers. No actual field coverage or autonomous execution is claimed here.

## What to do with the result

A collector can use this release to plan checks, compare shelter shortfalls and ask where the model is uncertain. Road safety, evacuation figures, closure decisions and resource deployment still require confirmation from authorised teams. No automatic public alert or routing change was introduced.

**The highest-value next step is a matched field trial.** Freeze the forecast and comparison rule before a new storm. For the same checkpoints and times, record rain at a known gauge, starting water level, outlet condition, depth against a fixed marker and verified road status. Include wet and genuinely observed dry cases. Keep uncertain reports unknown. Separate storms for evaluation, report missed hazards, false alarms and lead time, and seek a reviewer independent of the model. Keep experimental changes isolated until a fresh study meets its rules.

## Software and release evidence

| Check | Local result |
|---|---|
| TypeScript and Vitest | Compilation succeeded and 124 tests passed |
| Python | 19 tests passed |
| Playwright in Chromium | 41 workflows passed, including five new workflows and the extended amendment test |
| Data and reproduction | 24 pinned JSON inputs, saved historical replay and three inspection lists verified |
| Raw archive replay | Both fitted models and both result files matched their original bytes |
| Second calculation | 30 score rows and three spatial comparisons matched using the same parsed records |
| Offline artifact | 2,318,830 bytes · SHA-256 `6b021049c677873bae77e9f027bb50e576505b07e2db4044747775c46f8a8e85` |

The application code was tested at a9f76ff on main. The final source revision and artifact identity are in the private release receipt. See the review logs for reproduction and clean-package results. The evidence supplement preserves failures, corrections, screenshots and Git history. It is private and must be reviewed before any external sharing.

The competition estimate remains 78/100 internally with conditional potential of 89/100. No official score was issued. Exact Codex selector, reasoning effort and task token usage were unavailable. The 4 January 2027 target requires eligibility confirmation. Public release rights, hosted checks, independent reviewer outcomes and prospective field evidence remain open.

## Sources and reproducibility

- [Chennai DSS station archive via CashlessConsumer](https://huggingface.co/datasets/CashlessConsumer/chennai-flood-monitor-transactions/tree/e8db7c44ebb36aa4a7e04b20dc2935ae2253d0c6/data) and [GCC street inventory adapted by @reclaimchennai](https://github.com/reclaimchennai/chennai-monsoon-map/tree/56c3a6a20f93b8f301cfab474cdbafb94a525ef4).
- [Iowa Environmental Mesonet aviation reports](https://mesonet.agron.iastate.edu/request/download.phtml) and [Open-Meteo previous runs](https://open-meteo.com/en/docs/previous-runs-api). Source terms and transformations are in the source package under data/flow/SOURCES.md.
- The source package includes model files, checks, the two pre-score plans and exact retrieval scripts. Original archives are excluded. Reproducing from upstream depends on access and stable source contents. The arithmetic check shares the original parsed cases. No independent evaluator or real-world benefit is implied.
