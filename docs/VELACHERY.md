# Velachery review record · 26 December 2026

**Fictional exercise only. Do not use for emergency navigation.**

## Decision tested

A collector has nominal capacity for 990 people and 1,000 simulated requests. Does adding 50 places help the people still waiting? The test uses historic rainfall labels on today's mapped geometry with four invented centres. No real 2015 or 2023 response is reconstructed. Each plan starts fresh. An assigned place is neither an arrival nor a safe journey.

| 4 Dec 2023 replay | Model rain so far | Assigned | Still waiting | Gain from 50 more places at B alone |
|---|---:|---:|---:|---:|
| Start | 0 mm | 990 | 10 | 10 |
| Hour 7 | 46.1 mm | 990 | 10 | 10 |
| Hour 8 | 50.1 mm | 790 | 210 | 0 |
| Hour 12 | 84.1 mm | 790 | 210 | 0 |
| Hour 14 | 101.9 mm | 670 | 330 | 50 |
| Hour 21 | 165.3 mm | 670 | 330 | 50 |
| Hour 22 | 176.6 mm | 660 | 340 | 0 |
| Hour 24 | 208.4 mm | 660 | 340 | 0 |

At hour 14 one eligible centre remains for VGP Selva Nagar, but places are contested. Either B or D independently adds 50 assignments if expanded. At hour 22, Vijaynagar and VGP Selva Nagar have no modelled path to any centre. Neither shortage is solved by increasing capacity alone. The correct exercise response is to request field checks of access, transport and local support. The switches above are consequences of trial assumptions. They cannot establish evacuation times or rainfall thresholds for Velachery.

## Reproducible method

1. Use an approximately 2.7 km square with a local metre projection. Clip the mapped ways, filter by class and access, and preserve junction identity. Streets outside the boundary cannot complete a path. Only street geometry available in the extract is considered. Labels and the eight representative group points use nearest graph nodes. Group requests are provided directly, never inferred from building count.
2. Use one precipitation value for all cells for each preceding hour labelled by the provider. Archive days select the 24 labels 00:00 through 23:00 IST, which can differ from civil-day or meteorological daily totals. The recent series is a model estimate through the device's last completed local hour in IST, at a fixed location. Imported weather is labelled unverified. A manual total is spread evenly over its selected duration. Each replay starts with empty storage. Prior saturation is unknown.
3. On a 45 × 44 mesh, hourly available storage is 0.94 × max(0, previous storage + 0.82 × rain − drainage). The default drainage allowance is 4 mm/h. Send 32% of that balance to lower cells among the eight neighbours, proportional to downhill slope, wherever possible. There is no boundary inflow or outflow. Use a terrain multiplier of 1 + (6 − elevation in m) / 22 clamped to 0.8–1.3. The optional history multiplier is 1.18 for a cell centre within 42 m of an archived positive street feature.
4. Use an illustrative relative index. Watch starts at 18, high at 50 and critical at 115. These are trial index values with no calibration as water levels or probabilities. Show the maximum class touched by each footprint. Assign each footprint to one group using the nearest area anchor to its first intersected grid cell in row order. Cell inspection includes all intersections, so summing cell counts double-counts buildings. There are only 56 explicit residential tags in 8,214 mapped footprints. All other occupancy is unknown.
5. Use maximum class per street segment. Exclude critical cells, manual cell and way closures, and optional historic report buffers. Apply assumed class speeds of 26, 20, 14 or 9 km/h, a watch multiplier of 1.2 or high multiplier of 1.8, and selected traffic and street delays. Round each segment up to a second. Run Dijkstra on directed segments. Respect encoded one-way directions. Grade separation, turn restrictions, condition of bridges, vehicle-specific limits, legal access and capacity constraints on roads remain unresolved. Each group has one origin and may split.
6. Set usable capacity to zero for inactive, excluded and critical sites. Ignore unavailable trips and journeys above the default 15-minute limit. Maximise covered requests, then minimise total person-seconds with residual minimum-cost flow. The dry comparison keeps the selected locations, active switches, capacity, travel limit and demand, and removes the disruptions. It is a counterfactual. Effects of separate interventions cannot be added.
7. Round trips up for every assigned origin and destination pair at 24 seats per vehicle. Road pressure counts the highest number of planned vehicle trips on any segment of a way. It is neither measured congestion nor a fleet schedule. For supplies, count 3 L per request per exercise period, including unassigned people. Both inputs are editable assumptions. The draft is local and unsent.

## What changes the answer

| Change at hour 24 | Flagged buildings | Residential tags among them | Excluded segments | Assigned |
|---|---:|---:|---:|---:|
| Default | 2,435 | 18 | 487 | 660 |
| Drainage 2 mm/h | 3,475 | 23 | 753 | 660 |
| Drainage 6 mm/h | 1,190 | 10 | 307 | 670 |
| Historical weight off | 2,162 | 17 | 422 | 660 |
| Double travel times | 2,435 | 18 | 487 | 415 |

The 2015 replay is the clearest failure. The coarse 57.9 mm series produces zero flagged buildings and zero excluded streets at the default hour 24, despite 359 positive archived street reports for that date. The method starts dry and omits river, tidal, tank and drainage-system dynamics. The reports may themselves be incomplete or duplicated. They inform the optional weight, so they cannot serve as an independent accuracy benchmark. The separate conservative buffer test excludes 3,016 segments and all four centres. This deliberately severe scenario is not a measured closure map. Never treat low scores as an all-clear.

## Checks performed

Node 24.24.0 and npm 11.21.3. The full check ran 22 Vitest cases, TypeScript, a Vite single-file release and 19 Playwright Chromium workflows. Eleven calculation and eleven browser cases concern this pilot. The rest cover the retained original drill. Browser runs used a compatible local Chromium binary supplied through CRISISROUTE_CHROMIUM.

- Verified data bounds, coordinate round trips, conservation of people, places and model storage, timing, closures, capacity, untrusted imports and source labels. Compared 96 route pairs to independent repeated edge relaxation on the same weighted graphs. Compared 300 small allocations to exhaustive enumeration. Checked conservation across 30 additional scenarios. These are checks within the test cases.
- Browser checks cover cursor and keyboard, map layers and inspection, relocation, road edits, hourly interventions, settings, JSON replay, briefing downloads and stale weather rejection. Corrected an initial wrong accessible role for the coordinate field, then repaired label collisions on narrow layouts. Checked eight widths from 320 to 1,366 pixels plus a 1,440-pixel dashboard. The network test uses controlled weather responses. A separate manual preview fetch returned 24 model hours ending 18:00 IST on 26 December 2026. It cannot guarantee future availability.
- No independent flood validation, surveyed passability, field trial, beneficiary outcomes, physical device coverage, cross-browser certification or live operations are claimed. Check the model against other timestamped events with independent observed extent, road and gauge records before considering any operational interpretation. Compare misses and false positives by area. Use simulated cases for a review with a responder before expanding the map.

For checks, rollout and source terms see [README](../README.md), [data references](../data/SOURCES.md) and [feasibility](FEASIBILITY.md).
