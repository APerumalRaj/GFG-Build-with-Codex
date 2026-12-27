# CrisisRoute 0.3 · Test plan recorded before scoring

27 December 2026 · Sholinganallur. Fictional exercise only. Do not use for emergency navigation.

The purpose is to help a district team compare tomorrow's rain scenarios, find possible access losses, calculate planning ranges, prepare resources and propose checks for human review. Keep the original drills. Never infer live vacancies or automatic transfer, attendance, work or movement orders. Local data are limited. A failed model stays in the evidence record.

## Test separation

Start from the 0.2 runoff calculation without its Velachery-specific history weight. Use mapped terrain and rainfall only for the new screen. No target polygons, historical points or proximity to them in the predictors. The two satellite layers' approximate cover was checked for feasibility before this plan, not used in features or scoring thresholds.

1. Development on the Oct–Nov 2005 IRS extent. Compare the original method to a first candidate including antecedent wetness and relative terrain. Review failures. Use the peak across that interval. Retire this event after the run.
2. Review a revised candidate against positive street reports near the start of November 2017. Check the last preceding complete hour in IST and allow a separate neighbourhood tolerance. Report unique streets and flagged land share. This small set can expose a miss. It cannot establish precision.
3. Freeze the next candidate. Compare to the unchanged baseline once on the separate NRSC December 2015 map using the peak for 1–7 December. This is a different spatial target and region from the 0.2 Velachery street replay. Also check dated November 2025 local crowd observations where usable, without tuning on either result. No re-evaluation of a previous storm after seeing its score. The shared geographic footprint means this tests another event, not transfer to a new city.

Use a fixed 64 × 62 mesh. Exclude mapped standing water cell centres in both maps. A positive is a remaining cell whose centre lies inside the mapped extent. Compare predicted high or critical cells to the footprint. Report the intersection, missed and extra cells, precision against that map, recall and intersection over union. Extra cells are outside this map, not confirmed dry. Include a separate top-fifth ranking using the same area budget for both models. Compact screening is valuable only if it concentrates more mapped flooding than unprioritised selection. A low overlap, a missed location or a weak benchmark must remain visible. Do not claim predictive safety even with strong overlap. No satellite date or grid comparison can verify occupied homes or hourly onset.

## Independent weather check

Compare archived day-minus-one GFS and ECMWF precipitation to the local station CHNZ15SRG11, once each for Oct–Dec 2024 and 2025. Use complete non-overlapping 72-hour totals from 1 October through 29 December. The station date has no reliable reporting time. Compare date-aligned days and show a separate sensitivity for 24-hour totals ending around 08:30 IST. Never choose alignment by the better score. Report omissions, mean absolute error and whether high totals were missed. Compare GFS with a simple two-model average on 2024 first. Freeze the default ahead of 2025. Do not conflate weather errors with mapped flood agreement.

## Workflow verification

Check rainfall validation, exposure accounting, route and capacity restrictions, supply loads, population assumptions, timing, alternative travel scenarios, no-access and bad-data paths, drafts, saved drills, responsive layouts and earlier functionality. These use repeatable synthetic and software checks independently of the event rounds. Exercise input percentages are for sensitivity, not fitted estimates. No official orders or operational route recommendations.

### Added before first spatial evaluation and before testing the second weather season

A separate December 2024 Sentinel-1 interpretation was located after designing the tests. Reserve it for a second independent final spatial check using December 1–15. Raster cell reference rule fixed at 10 or more positive source pixels per pilot cell (roughly a quarter to a third of a cell), no-data remains unknown. For point checks use the containing cell or an immediate neighbour for tolerance. For the 2017 multi-segment reports use a unique street's length midpoint inside the box. No timing is inferred from satellite maps. Replays start with 48 hours of previous rain, real or explicitly assumed. The 0.2 comparator starts with its own daily reset and no location-specific history, same map and ERA5 inputs.

In the 2024 weather development season the two-model mean reduced 72-hour mean absolute error from 25.85 to 24.08 mm. Both missed two of three blocks at or above the illustrative 100 mm mark. Use the mean for the default forecast, keep each model individually selectable and display disagreement. Freeze this choice for the 2025 test. An ensemble range is not a confidence interval.

## Additional action after the frozen model missed events

The frozen revision picked up only 167 of 1,043 NRSC cells. It matched 74 of 107 Sentinel interpretation cells but flagged 1,917 of 3,500 land cells. It failed to match the three November 2025 reports. These are inadequate results for predictions. Keep this model as a switchable scenario with its measured limits. Do not fit it to those results. Disable any reliance on it as a sole trigger for the new field-check layer. Add manual reports that can flag locations irrespective of the rain signal.

Use an independent, fixed-budget welfare check list that combines populated cells, local depressions, street access and only a small contribution from the uncertain rain screen. Allocate the first 700 land cells (one fifth) to field review. Reserve the local 2021 and 2023 municipal year-tagged street points for a fresh check. Geocoding and availability have been checked. No prediction scores have been inspected. Use the maximum replay index across each available November event window for 2021 and early December for 2023. Report exact and neighbouring matches and the neighbouring footprint of the list. Use street points only, deduplicate within cells. A few retrospective points cannot validate the rule. Do not select settings by repeatedly revisiting the same test.

## Additional daily rain comparison before scoring the July–September seasons

Two 100 mm three-day misses in the held-out October–December 2025 blocks merit a separate daily check. Keep the operational default frozen. Use new dates only, 1 July through 28 September inclusive in 2024 and 2025. The two seasons each have 90 daily comparisons available if station and forecast series are complete. No pooling with the three-day checks. The archive has the model inputs. Check station completeness inside the comparison.

Compare the paired mean with an alternative that uses whichever of the two models has the higher daily total. Keep the entire 24-hour profile of the chosen model, never pick each hour separately. Show mean absolute error, bias, and missed and additional flags using 25 mm per day as an exploratory exercise threshold, chosen before looking at these results. It is not a warning level. Use the same IST labels as in the app (00–23). Separately check totals ending with the 08:00 IST label because gauge timing is unresolved. Development on 2024. If the wetter alternative improves detection without excessive additional flags, offer it as a stress test. Otherwise retain the manual model selection and show both totals. Evaluate once on the new 2025 days. Do not retune on those days.
