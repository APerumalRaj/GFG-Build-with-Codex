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
