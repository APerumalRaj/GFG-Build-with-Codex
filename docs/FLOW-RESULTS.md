# Velachery 0.4 · review on 28 December 2026 IST

**Fictional exercise only. Do not use for emergency navigation.**

## Release decision

Keep the physical calculation available for testing decisions under assumptions. Keep all learned scores experimental. Neither the old nor the new experiments demonstrate reliable flood forecasting. A physically consistent answer can still be geographically incorrect. No city or flood authority has validated this prototype.

See [the evaluation protocol](FLOW-PROTOCOL.md), [source notes](../data/flow/SOURCES.md), [daily workflow](DAILY.md) and the saved summaries in data/flow. The old Sholinganallur comparisons remain retired. The new trials use different place, sensor or time targets. The data comes from the same broad Chennai climate region, so transfer to another city remains untested.

## What the checks showed

| Target | Fit / new test | Experimental | Reference | Interpretation |
|---|---|---:|---:|---|
| Rain ≥5 mm · Mar–Apr 2025 | 206 / 61 days | 0.02800 | 0.03196 | 1/2 detected, one extra |
| Rain ≥5 mm · May–Jun 2025 | 267 / 40 days | 0.07147 | 0.04753 | 0/2 detected, three extra |
| Channel +2 h · Nov 2025 | 270 / 30 | 0.016743 | 0.015333 | 7 changing windows |
| Channel +2 h · Dec 2025 | 300 / 31 | 0.012595 | 0.012581 | 9 changing windows |
| Channel +2 h · Jan–Feb 2026 | 330 initial / 58 | 0.006552 | 0.006552 | 9 changes, all missed |
| GCC 2020 hotspots in top fifth | 6 independent reported cells | 2/6 | 2/6 | Equal to elevation alone |

Weather uses Brier loss vs training frequency and a fixed 25% flag. Only two positives per test. A direct mean rainfall threshold missed both on the second split and produced four extras. The 21 unusable May–June days are missing. Local 00–23 hourly labels may differ from the gauge accumulation window. Previous-day model vintages are a proxy for lead time. They need not match a single 18:00 forecast. The Anna University station is about 3.6 km from the centre. These are rain checks only.

Channel error is mean absolute error in instrument units vs persistence. The initial regression missed its target, so the next used a half-weight correction from recent changes and no offset. After a shape mismatch during evaluation, the combined linear coefficients were evaluated explicitly. Changed-only December error was 0.043383 vs 0.043333. A subsequent direction-conditioned rolling median learned from earlier completed windows only. It issued zero change throughout 58 fresh windows and tied persistence at 0.042222 on the nine changes. Different splits have different difficulty. Smaller absolute errors between rows do not show improvement. Station readings cannot establish local street depth.

The approved map budget was 379 of 1,898 land cells, frozen before scoring. Five of six hotspots were within a cell of a prioritised location. That wider area covered 1,445 of 1,980 cells. Elevation alone covered all six within 617 cells. The NEM inventory has no confirmed dry cells. This test cannot support a false-alarm rate, point prediction or an accuracy percentage for flooded streets.

## Physical and planning assumptions

The 45 × 44 grid spans approximately 2.71 × 2.66 km. Each of 192 quarter-hour steps adds rain, removes infiltration and background flow, applies pumps and outlets, shares limited water across mapped conduits and distributes part of remaining excess downhill. Transfers become available next step. No water enters from outside. Surface storage starts empty. Prior rain dampens assumed infiltration. Pond storage is an assumed extra capacity for mapped water cells. A blocked area reduces outgoing drainage. Outlet availability approximates constraints without tidal reversal. The model has no backwater solution, sewer surcharge, building floor levels or surveyed microtopography.

316 reaches intersect. 189 met the completeness and direction rules. 155 cross a cell boundary. 11 outlets are marked. In the earlier directed network audit only nine intersecting reaches could be traced to a recorded outlet. The rectangular Manning estimate assumes full available depth at the specified roughness. It is not a calibrated pipe model. Background and outlet losses are logged separately. The volume residual is a numerical check only.

Population is a projected residential layer of about 189,931 people. A uniform percentage can test added occupancy. The user can replace assumed transfer counts by area. Building touches count mapped footprints and tags, never homes proven submerged. Eight areas are assigned by nearest marker, not administrative boundaries. The map's first high hour uses hourly snapshots. Hours need not be consecutive. The 48-hour window may end with water still present.

Trips and capacities are fictional. Two streams are routed from eight origins, weighted by projected population, to hypothetical school and office points. A volume-to-capacity function feeds delay back into shelter access without iterative equilibrium. Critical segments are excluded. Other delays, seat limits, driver cycles and centre capacities remain assumptions. A minimum-cost maximum flow assigns eligible requests. Unassigned demand is carried separately. The briefing does not issue a closure, travel order, evacuation or public notification.

## Review exercise

At H+3 in the manual 120 mm / 6 h drill, 46.4 mm has fallen. 44,956 modelled people are in flagged cells, 2,502 footprints touch them, 355 segments are excluded and 990 of 4,046 shelter requests can be placed. Clearing the Vijaynagar blockage and assuming a 500 L/s pump from the start leaves 2,477 unmatched instead of 3,056. Clearing alone leaves 2,916. These are scenario differences.

Holding everything else fixed, 80% rainfall leaves 737 unmatched and 120% leaves 5,644. Restricting outlet availability to 15% gives 3,993. Halving shelter capacities gives 3,551. A reasonable first check is actual rain intensity and local timing. School and office reductions cut the overload count from 84 to 4 under the base rain. No backlog, evacuation congestion, transit or actual travel count is measured.

## Reproduction

Source inputs, new evaluation partitions and model coefficients are distinct from daily operational records. Published JSON summaries can be reviewed without rerunning any retired evaluation. Source records are not bundled. For scientific replication only, using a separate directory with the documented snapshots and Python 3 with numpy, pandas, scikit-learn, shapely and pyarrow, use the following. Replication is not a new independent test.

~~~sh
python scripts/flow_layers.py "$SURVEY_DIRECTORY" "$LOCAL_GHS_TILE"
python scripts/fit_flow.py "$TRANSACTIONS_AND_FORECASTS" develop
python scripts/fit_flow.py "$TRANSACTIONS_AND_FORECASTS" final
python scripts/drift.py "$TRANSACTIONS_AND_FORECASTS"
node_modules/.bin/esbuild scripts/flow_lock.ts --bundle --platform=node --outfile="$OUT/lock.cjs"
node "$OUT/lock.cjs" "$OUT/priorities.json"
python scripts/flow_score.py "$OUT/priorities.json" "$OUT/hotspots_gcc_nem2020.parquet"
~~~

The tile argument can be omitted to use the original fetcher. Forecast files are v4-YEAR-MODEL.json for 2024 and 2025. Request precipitation_previous_day1 from the previous-runs endpoint for latitude 12.98 longitude 80.22, models gfs_global and ecmwf_ifs025 separately, Jan 1 through Dec 31, Asia/Kolkata. Transaction filenames are srg_rain.parquet and awlr_waterlevel.parquet. The station snapshots are mutable. Compare stored hashes before claiming a replication.

## Next evidence gate

Collect independent wet and fully observed dry checkpoint-days across storms, confirmed road closures, known reporting hours, gauge totals, drain invert and outlet connectivity and actual staffing. Compare lead time, calibration, missed events and false alarms by site and storm against a fixed baseline. Hold out entire events and locations. No automatic promotion, no public release and no copying this calibration to Kochi or Bengaluru.
