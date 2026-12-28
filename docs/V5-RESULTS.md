# CrisisRoute V5 · What changes when the drainage map is incomplete?

28 December 2026 IST · Velachery tabletop exercise. **Fictional exercise only. Do not use for emergency navigation.** No public alerts or dispatch. The software measures the consequences of assumptions. Actual street depth, passability, inundation, evacuation counts and response benefits remain unverified.

## What to try

Open the standalone HTML, keep the 120 mm, six-hour storm and H+3. Only 46.4 mm has fallen by that hour. Select **Compare drainage** to hold weather, people and shelter settings fixed. Select **Drains**, then **Locate highest return**. The outline identifies an unresolved downstream connection where a survey could matter. Check source, dimensions, current storage and flow, or follow a named branch. Use **Inputs** to adjust V5 inlet capacity or background loss. **Reset drill** restores the as-drawn example. **Briefing** exports one selected scenario with assumptions and warnings.

## What the results mean

| Scenario at H+3 | People in flagged cells | Road segments excluded | Unmatched shelter requests | Outlet discharge to date, m³ |
|---|---:|---:|---:|---:|
| V4.1 grid transfers | 44,956 | 355 | 3,056 | 2,323 |
| V5 as drawn | 42,646 | 308 | 2,846 | 125 |
| V5 with inferred links | 42,030 | 322 | 2,792 | 325 |
| V5 as drawn, clear local blockage | 41,599 | 289 | 2,752 | 169 |
| V5 as drawn, clear and pump at 500 L/s | 37,378 | 257 | 2,372 | 99 |
| V5 as drawn, zero background loss | 57,714 | 352 | 4,203 | 136 |
| V5 as drawn, inlets closed | 39,539 | 302 | 2,568 | 0 |

V5's two network options isolate the effect of additional connections. The V4.1 comparison changes the physics as well. Both V5 options exclude 303 common segments. Another 5 appear only in the as-drawn exclusions and 19 only in the extended exclusions. That is 24 status changes even though the totals differ by 14. Five of the changed segments share the displayed name Velachery Bypass Road. Names may group separate map features. Verify actual route conditions independently.

Clearing the assumed blockage in Vijaynagar and adding pumping from H+0 leaves 474 fewer unmatched requests in this scenario, about 16.7%. No reduction in real evacuations has been measured. The result depends on the assumed transfer and shelter fractions, network and pump location. Some water is removed by pumping before it would have reached outlets.

**The background assumption matters more here than adding links.** At H+3 the model assigns 38,414 m³ to unrecorded drainage versus 125 m³ discharged through marked outlets. Setting the unrecorded term to zero adds 1,357 unmatched requests. A 20% decrease or increase in rainfall gives 395 or 5,363 unmatched under the default V5 network. These tests change one item at a time. They are scenarios with no probability attached.

Closing all inlets can lower early exposure even with water conserved. Water moves between cells, collects near unresolved ends and crosses threshold boundaries at different times. At H+48 the closed-inlet exercise has 8,225 people in flagged cells against 7,723 as drawn. Never interpret the H+3 result as a reason to obstruct drainage.

## Which physical assumptions changed?

| Network property | As drawn | With inferred links |
|---|---:|---:|
| Active reaches including within-cell runs | 188 | 255 |
| Within-cell reaches | 33 | 49 |
| Distinct active junction IDs including endpoints | 299 | 333 |
| Reaches with any directed path to a marked outlet | 3 | 6 |
| Marked outlets reached out of 11 | 2 | 3 |
| Distinct unresolved downstream ends | 120 | 115 |

Of 316 intersecting original reaches, 189 passed the existing direction, geometry and flag checks. One leaves an outlet node. Of 68 extension candidates, one more leaves a marked outlet. Both are excluded. Only the 11 original outlet identities are recognized. No link was added using historical flood labels. A path establishes connectivity under that graph, with no assurance that a channel is clear or every branch connects. Original geometry can be incomplete or outdated. See [source notes](../data/flow/SOURCES.md).

- The original surface grid has 1,980 cells and a 15-minute step. Land inlets capture excess above local storage at a maximum assumed 20 mm/h per contributing cell, adjusted for blockage. This allowance applies once across all local inlets, split by nominal full flow. Same-cell channels can store water, and only equal junction IDs transfer it directly. Water reaching the surface can enter drains again on subsequent steps.
- Each rectangular reach has finite capacity equal to width × full depth × length. Storage determines mean wetted depth. Manning flow uses wetted perimeter, surveyed slope and assumed roughness 0.016. Blockage reduces discharge at the source. Outlet availability acts on reaches ending at marked outlets and the separately assumed background loss. It is a rate multiplier, with no explicit tide model.
- A topological pass routes each 60-second increment. The implicit storage equation is `Vnew + dt × Q(Vnew) = Vold + Vin`, tabulated with 256 depth intervals concentrated near empty. Upstream overflow returns to the inlet cell. Flow reaching an unresolved downstream end returns to that end's surface cell. Such returns are a model boundary assumption. Missing or buried continuation can make this choice wrong. Branches share upstream receipts by nominal full-flow capacity.
- At H+3 the default model has taken in 15,888.73 m³. It holds 1,038.36 m³ in reaches, releases 125.22 m³, returns 14,725.15 m³ at unresolved ends and has zero overflow. The largest return is about 367 m³ at W177_F11 in the Gangai Nagar zone. That is a survey question, with no observed blockage or verified flooding implied. Cumulative returns can count the same water again. They are internal transfers.
- Overall rain equals soil uptake, assumed background removal, pumping, outlet discharge and storage across both surface and drains, within rounding. The largest absolute hourly residual across the 14 reported runs was below 0.000001 m³. Conservation is necessary for simulation quality and cannot establish accuracy.

## Numerical verification and limits

The [predeclared check](V5-PROTOCOL.md) used a synthetic 100 m open rectangular reach, width 1.2 m, full depth 1 m, slope 0.005, roughness 0.016 and constant input 0.12 m³/s over two hours. [EPA SWMM](https://www.epa.gov/water-research/storm-water-management-model-swmm) engine 52004 used kinematic routing at one-second steps with a free outfall. It yielded 0.1101584 m final depth. V5 yielded 0.1101701 m, about 0.0106% relative difference. Final reference discharge and V5's last quarter-hour mean were both 0.12 m³/s to six decimals. Both met the 2% tolerance. This verifies one steady case. It cannot establish storm timing, junction backwater, real drain shape, pressure, tide, reverse flow, inlet location, partial obstruction or street-level skill. V5 is a simplified reservoir model. The full city SWMM model was never run or validated by this test.

| Drain step | H+3 total stored m³ | H+3 released m³ | H+48 total stored m³ | H+48 released m³ |
|---|---:|---:|---:|---:|
| 300 s | 272,415.8374 | 125.2173 | 528,615.0712 | 399.9322 |
| 60 s | 272,415.8378 | 125.2168 | 528,618.3967 | 399.9323 |
| 30 s | 272,415.8379 | 125.2168 | 528,618.8140 | 399.9323 |

All three gave 2,846 unmatched requests and 308 excluded road segments at H+3, then 93 and 325 at H+48. Retain 60 s for this prototype. This is a narrow sensitivity check. Changing the surface time step or testing rapidly changing inflow may give different results.

## Reproduce

Use Node 24 after npm ci. Run the following from the repository root. The optional Python reference uses an isolated environment and does not ship with the browser app.

~~~sh
npm run check
node scripts/validate-artifact.mjs --offline
node_modules/.bin/esbuild scripts/v5-experiment.ts --bundle --platform=node --outfile=verification/v5.cjs
node verification/v5.cjs > verification/v5.json
python -m venv verification/venv
verification/venv/bin/python -m pip install swmm-toolkit==0.17.0
verification/venv/bin/python scripts/v5-reference.py verification/v5.json
~~~

No city observations were added, no consumed evaluation split was retuned and no statistical model was promoted. The daily ledger and its replay still compute the original V4.1 issue. Verify actual geometry and background removal, then predeclare a new independent paired event evaluation before making any prediction claim.
