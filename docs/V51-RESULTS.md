# CrisisRoute V5.1 · Decision review and historical learning

**28 December 2026 IST · CR-08 · Offline review build**

CrisisRoute can detect a documented process failure, show the costs of a different travel plan and flag when its own model conflicts with local evidence. None of the three school cases establishes which decision caused a better outcome. Keep all new learning outside operational use. This exercise cannot certify a road, issue an alert or direct an evacuation.

## Try it in two minutes

1. Open the standalone HTML in a browser. Select **Decision review → 21 Oct 2026**. Read the reported action, independent test and later evidence from left to right. Choose **Export case** to keep all three together.
2. Compare **Archived inputs** with **100 mm stress test**. Select a drain map, background removal rate and travel plan. **Open on map** loads that exact exercise at H+19, replacing the current drill. **Briefing** records altered inputs and the warning from the original replay. Reset with **Use manual**. This path never writes historical data to the forecast book.
3. Open the November case. Compare the 07:30 traffic result with the AGS Colony check through 10:30. In the rescue notice exercise, change the hypothetical contact date from 28 November 2015 to 1 December. The documented record stays fixed.
4. Choose **Learning results**. Switch between airports, inspect any of the 219 Chennai feedback windows and compare all sensor readings with changing readings alone. Each date, assumption and limitation matters.

## Which decisions deserve a challenge?

### A documented process gap

India’s [Comptroller and Auditor General, Report 4 of 2017](https://cag.gov.in/en/audit-report/details/45722), [chapter 6, §6.4.1, printed page 108](https://d1jmc0u14z2tmp.cloudfront.net/uploads/download_audit_report/2016/Chapter_6_Disaster_Management_of_Report_No_4_of_2017_-_Performance_Audit_of_Flood_Management_and_Response.pdf), documents a three-day notice guideline. Tamil Nadu contacted the director of the National Disaster Response Force on 1 December 2015 after flooding. Using 1 December as the reference gives zero calendar days of lead and a three-day shortfall. The corresponding benchmark is 28 November.

**Process improvement.** When credible warnings warrant it, open an advance readiness check, record contact and acknowledgement, and escalate missing responses. The calculation supports the audit’s finding of late notice. It does not establish the exact deployment time, the information available on 28 November or a number of lives that earlier action would have saved.

### A case where the model failed its own evidence check

The three Chennai examples are selected historical replays. The decisions and one positive location report were known before evaluation. Forecast inputs came from earlier archived runs. Neither the official decision nor later news determines the simulated choice. The reports document plans or announcements. They do not measure attendance or actual reductions in traffic.

| Morning in 2026 | Public record | Forecast input by 07:30 IST | Independent travel test | Evidence review |
|---|---|---:|---|---|
| 21 October | [Schools closed](https://www.thestatesman.com/cities/chennai/chennai-rain-alert-schools-shut-in-5-districts-residents-told-to-stay-indoors-as-more-showers-loom-1503653223.html/amp) | 8–20.68 mm | Normal trips passed all 12 variants | **Withhold.** All 12 missed reported waterlogging at AGS Colony. Require independent local access checks. |
| 23 October | [Normal schedule reported](https://timesofindia.indiatimes.com/education/news/tamil-nadu-school-holiday-update-check-district-wise-school-status-for-october-23/articleshow/135132228.cms) | 8.33–8.60 mm | Agrees with the reported schedule | No matched local outcome. Lingering water, actual opening and attendance remain unknown. |
| 2 November | [School and college closure reported](https://timesofindia.indiatimes.com/education/news/chennai-tiruvallur-schools-closed-today-as-cyclone-murasu-brings-heavy-rain-alert/articleshow/135443847.cms) | 4.30–20.57 mm | The school-only traffic test would retain normal trips | Two of 12 variants flagged AGS Colony through 10:30. Both used ECMWF and zero background removal. Wind, colleges and local outcomes are missing. Review the disagreement without reversing the precaution. |

[The News Minute](https://www.thenewsminute.com/tamil-nadu/chennai-rains-t-nagar-velachery-and-other-areas-face-waterlogging) and [The New Indian Express](https://www.newindianexpress.com/amp/story/cities/chennai/2026/Oct/22/parts-of-chennai-inundated-after-overnight-rain) support a qualitative area-level check on 21 October. Neither supplies a complete street-depth survey. The 12 variants share weather and infrastructure. They represent one documented miss at one location. They are not 12 independent flood events.

### What would changing the decision have done?

At 07:30 on all three archived mornings, each model variant left zero simulated trips without a route. The dry reference already had 30 overloaded segments. With 450 assumed school trips and 1,600 office trips, the choices gave the following results.

| Travel plan | Assumed trips removed | Overloaded segments | Trips without a route |
|---|---:|---:|---:|
| Normal demand | 0 | 30 | 0 |
| Reduce school travel 90% | 405 | 21 | 0 |
| Also reduce office travel 70% | 1,525 | 0 | 0 |

In the two closure cases, the simulated alternative would retain 405 more planned trips at the cost of nine additional overloaded segments. This says nothing about the value of keeping children off unsafe streets. The illustrative traffic rule prioritises the fewest cancelled trips among plans with zero unroutable trips and no more than 30 overloaded segments in every variant. Different public priorities can change that trade-off.

The **separate hypothetical stress test** puts 100 mm into the six hours ending at 07:30. No archived or measured rainfall was replaced. Each row uses the same water conditions for all three travel choices.

| Drain map | Background removal | Excluded segments | Trips without a route, normal / school cut / both cuts | Unmatched shelter requests |
|---|---:|---:|---:|---:|
| As drawn | 3 mm/h | 919 | 1,852 / 1,448 / 466 | 7,294 |
| As drawn | 0 mm/h | 1,063 | 2,050 / 1,646 / 525 | 8,437 |
| Inferred links | 3 mm/h | 949 | 2,050 / 1,646 / 525 | 7,355 |
| Inferred links | 0 mm/h | 1,083 | 2,050 / 1,646 / 525 | 8,213 |

**Every option failed.** The combined cuts reduce the count of trips without a route by 1,386–1,525 largely because those trips are removed from demand. Trip allocation is rounded by area. Overload can fall to zero when travellers cannot enter the network. The shelter gap is unchanged within each row. Travel reductions alone cannot solve isolation in this exercise. Check access and assisted transport options separately.

Removing assumed background drainage adds 1,143 unmatched requests as drawn and 858 with inferred links. At 3 mm/h the inferred network increases the gap by 61. At zero it decreases it by 224. This reversal makes measured background removal and drain continuity higher priorities than picking whichever map looks best.

## Did the system learn from its errors?

Two separate tests asked whether a six-hour window contained a current rain code in a complete set of twelve airport messages. These are tests of reported weather. No airport score measures flood depth, passability or evacuated population.

Training covered 2 January–29 May 2026. Feedback ran 1 June–29 July. The learner froze on 1 August. Two-day buffers separate the phases. The October and November decision dates and surrounding days stayed outside both weather tests. The six-hour weather series uses successive fixed 24-hour lead values. It differs from the single archived runs used for decisions.

| Airport and test period | Scored windows | Positive windows | Hits before → after | Misses before → after | False flags before → after | Brier loss before → after | 95% interval for loss reduction |
|---|---:|---:|---:|---:|---:|---:|---:|
| Chennai, Aug–Sep | 221 | 26 | 3 → 0 | 23 → 26 | 7 → 0 | 0.107636 → 0.105504 | −0.00495 to 0.00974 |
| Chennai, Oct–14 Dec | 231 | 18 | 2 → 0 | 16 → 18 | 0 → 0 | 0.056848 → 0.056612 | −0.00486 to 0.00475 |
| Kochi, Aug–Sep | 186 | 51 | 13 → 27 | 38 → 24 | 6 → 30 | 0.211554 → 0.176025 | −0.00228 to 0.08776 |
| Kochi, Oct–14 Dec | 199 | 20 | 11 → 14 | 9 → 6 | 8 → 24 | 0.072425 → 0.070765 | −0.00647 to 0.01108 |

**Chennai.** Compare a smoothed frequency table with delayed corrections by rainfall amount and agreement between weather models. Older evidence drops out after 60 days. No feedback enters until 48 hours after a completed window. At a 50% threshold the learner missed all 44 positive windows despite slightly lower average loss. The original table also caught only five. Reject both for operational classification.

**Kochi.** After the Chennai failure, the second protocol used a regularised logistic model with both forecasts and time of day. Compare the initial fit with the refit after feedback at the same illustrative 20% threshold. It caught 17 additional positive windows but generated 40 additional false flags. Against the separate initial Kochi frequency table, it caught 41 versus 49 and raised 54 versus 84 false flags. It failed the no-extra-misses check against that table in both periods. Different cities, thresholds and exposure preclude a direct performance comparison across cities. Dates overlap, so storms may also be correlated.

Lower Brier loss means smaller squared probability error. The predeclared screen asks for at least 0.02 improvement, a positive lower bound on the paired weekly interval and no extra misses in each period. The intervals use 2,000 seeded resamples of seven-day blocks and are approximate with so few weeks. Neither correction qualifies. A second Python calculation matched all eight main before/after rows within 1e-12 for loss and exactly for the counts. This verifies arithmetic only.

### Four instrument locations in Chennai

One comparison per complete station-day predicts the 11:00–12:00 change from the preceding half-hour. Each station’s slope was updated from March–May errors, then frozen. The reference holds the last level constant. Units and instrument datum are unverified. Compare errors only within a station.

| Station | Training pairs | June pairs, changed | June mean absolute error before → after | 1 Jul–17 Aug pairs, changed | Later error before → after |
|---|---:|---:|---:|---:|---:|
| Madley | 91 | 30, 27 | 0.04200 → 0.04129 | 20, 18 | 0.35600 → 0.35986 |
| Rangarajapuram | 88 | 26, 23 | 0.03500 → 0.03312 | 45, 39 | 0.04000 → 0.06433 |
| Aranganathan | 82 | 29, 18 | 0.01586 → 0.01406 | 47, 28 | 0.01638 → 0.03503 |
| Jones Road | 64 | 22, 12 | 0.03591 → 0.04528 | 39, 29 | 0.37026 → 0.30458 |

Of 258 test pairs, 194 changed and 64 stayed flat. Three stations improved in June and only Jones Road improved later. No station supplied 30 changes in each test period. No changes were turned into street labels.

## Reproduce and inspect

- Install Node 24 dependencies with `npm ci --no-audit --no-fund`. Install Chromium via `npx playwright install chromium` or point CRISISROUTE_CHROMIUM to a compatible executable. Run `npm run check`. This verifies input hashes, recomputes the 36 historical and four hypothetical water simulations and 120 travel comparisons, checks the saved scenarios byte for byte, exercises the application and runs the browser suite.
- Run `python3 -B -m unittest discover -s tests -p test_history51.py -v` for additional input tests. Run `npm run verify:history` for the detailed results. The offline package includes derived weather windows and station summaries. Raw station archives require an additional preparation step.
- With pandas 2.2.3 and pyarrow 25.0.1, run `python3 scripts/history51.py verification/raw verification/rebuilt.json --fetch` and compare the result with data/flow/history51.json. Reuse the raw directory without --fetch for an exact local rerun. The local reconstruction matched. Public services may revise records, rate-limit or stop serving an archive. Retain differences for review. The input URLs and pinned water archive are in the script.
- Data come from [Open-Meteo previous runs](https://open-meteo.com/en/docs/previous-runs-api), [Open-Meteo single runs](https://open-meteo.com/en/docs/single-runs-api), the [Iowa Environmental Mesonet airport archive](https://mesonet.agron.iastate.edu/request/download.phtml) and [Chennai DSS via CashlessConsumer](https://huggingface.co/datasets/CashlessConsumer/chennai-flood-monitor-transactions). The pilot and Chennai airport are different locations. Of 1,388 calendar windows per station, 118 Chennai and 275 Kochi windows had incomplete or ambiguous reports among usable forecasts. Six more Kochi windows contained invalid forecast values. No missing label was counted as dry.
- Decision runs begin at 12:30 IST after a 00 UTC initialization on the preceding date. Use 48 hourly amounts ending at offsets +8 to +55 hours. Each forecast and its hourly mean are tested with both maps and both background assumptions. The dry-start model assumes 24 mm over the prior 48 hours. The AGS check asks whether any land cell in the approximate area reaches 30 mm of calculated excess through H+22. A press report cannot validate that threshold or identify the reason for a miss.

## Release checks and competition evidence

The tested implementation on main is da6e7d9. All 113 TypeScript tests, seven Python checks and 36 browser workflows passed. All 19 data fingerprints matched, and a deliberately altered weather file was rejected in an isolated copy. The private Worker passed a structural check only. The first clean rebuild caught 1,859 additional bytes of embedded data credits after a documentation edit. Comparing the exact inserted text accounted for every changed byte. The corrected offline HTML is 2,276,443 bytes. Its SHA-256 is `1986a654000f5703f96b9c1c919ebfa03d6c8e8508264706a4bcbddb6da6b016`.

This is an owner review, with no live deployment change. The previous internal assessment of 78/100 and conditional 89/100 is retained with no new marks. The [organizer’s rubric](https://www.geeksforgeeks.org/build-with-codex-access-code) weights lifecycle, Codex use, model and effort discipline, engineering and problem value at 30, 25, 20, 15 and 10. No independent V5.1 score or verified 90+ result is available. Source history and private test evidence accompany the review. The exact Codex selector, reasoning effort and task-specific token use remain unavailable. No score or configuration was inferred from user preferences.

## Next decision

Keep the V4.1 daily issue and all existing forecasts intact. Leave automated public advice disabled. The next useful test needs contemporaneous rainfall, water levels before the storm, timed route checks and a verified decision log including the warning available at the time. Compare prospective cases before changing thresholds. Archive confirmed failures and unknowns alongside successes. No new hosted release or public submission is included.
