# CrisisRoute · Velachery flood planning lab

**Fictional exercise only. Do not use for emergency navigation.**

A solo Build with Codex prototype for district teams to rehearse decisions under uncertainty. The default exercise compares water movement, access, shelter gaps, supplies and possible interventions across eight Velachery areas. The simulator uses real spatial inputs and uncalibrated assumptions. All learned corrections remain experimental.

**V6.4 planner trial · CR-24.** Open `dist/planner64.html` after `npm run build`. Use Practice to compare the worksheet and assisted views. Give new reviewers only the [facilitator guide](docs/V64-FACILITATOR.md) and the verified file. [Key and verification](docs/V64-RESULTS.md) contain answers. Independent participant results remain open. V6.1 remains the competition demo.

**V6.3 calibration research · CR-23.** Open `dist/calibration63.html` after `npm run build`. [Compare local effects and review the historical evidence](docs/V63-RESULTS.md). The shelter gap changes direction across hours. A separate canal study did worse than a constant zero in a follow-up check. Field calibration and operational use remain on hold. V6.1 is still the competition demo.

**V6.2 research branch · CR-22.** The [offline field companion](docs/V62-FIELD.md) checks paired forecasts, original receipts and independent outcomes. Run `npm run build` and open `dist/field62.html`. The V6.1 candidate in `dist/index.html` remains frozen. Field validation is open.

## Competition repository navigation

Review the [judge guide](docs/evidence/JUDGE-GUIDE.md), [lifecycle evidence index](docs/evidence/INDEX.md), [history cross-reference](docs/evidence/GIT-HISTORY.md), [publication scope and data limitations](docs/evidence/PUBLICATION-SCOPE.md) and [internal rubric scorecard](docs/evidence/SCORECARD.md). Original commit identifiers in older reports map to reconstructed public revisions. The private Codex evidence supplement and owner forecast service are not published here. Check the latest actual GitHub Actions result before claiming remote validation.

## Judge quick start · V6.1

[Two-minute walkthrough](docs/evidence/JUDGE-GUIDE.md#two-minute-walkthrough) · [Release notes and reproduction](docs/V61-CLOSURE.md) · [Architecture](docs/ARCHITECTURE.md) · [Report a reproducible issue](https://github.com/APerumalRaj/GFG-Build-with-Codex/issues)

Can a smaller district shelter gap hide a larger local shortage? Open the standalone file in a fresh browser profile. In **Simulation** leave 120 mm, six hours, H+3 and the as-drawn network unchanged. Choose **Run paired stress test** and **Export stress comparison**. Compare the three selected-input plans. The combined intervention cuts the simulated gap by 474 requests while the gaps in Baby Nagar and AGS Colony increase. The separate Timed review trial deliberately uses an older network.

Choose **Validation → Run synthetic example**. The hold remains visible because evidence is incomplete. Treat this as a check of the review workflow. Use synthetic inputs only in a demo or issue report. Do not attach real logs or locations.

## Run V6.1

[Versioned release checks](docs/V61-VERSIONS.md) describe what each execution compares, where to find its result and which decisions require human verification.

Open CrisisRoute-V6.1.html in a modern browser or build the repository using Node 24 with npm. No API key or server is required for the manual exercise.

~~~sh
npm ci --no-audit --no-fund
npm run build
npm run dev
~~~

Open dist/index.html after building, or use the development URL. Install Chromium with npx playwright install chromium and run npm run check. Unit tests use at most two workers to avoid competing for CPU during simultaneous simulation runs. The five-second per-test limit remains unchanged. CRISISROUTE_CHROMIUM can point to an existing compatible executable. The optional FLOW_SHOTS directory must be outside this repository. The standalone source release omits owner-specific hosting metadata. After building, run `node scripts/validate-artifact.mjs --offline` to verify the self-contained HTML structure, embedded data credits and fingerprint. Rebuild after any source credit edit because those notices ship inside the HTML. The default `node scripts/validate-artifact.mjs` (without the flag) checks the private hosted Worker and requires the full hosting checkout; it is intentionally not a portable-source test. Structural verification does not replace browser checks. A local file stores a separate log in that browser when available. Weather needs connectivity.

## V6.1 · Which reports can change the next forecast?

Open **Forecast log** to inspect the evidence behind an outcome. A missing or reused reference leaves the outcome unknown for scoring and learning. The original stays visible for correction. Check the underlying report before using **Amend outcome**. A new ID alone cannot establish independence. The same ID cannot be entered twice, even with different capitalization. Never create evidence for the demo.

In **Simulation → Field check order**, narrow screens show each area with its shelter assignments and highlighted shortfall. Select the area to focus the map. See the [stabilization review](docs/V61-RESULTS.md) for the synthetic conflict test, release checks and remaining risks.

## V6.0 · Does learning help across storms?

Choose **Validation → Run synthetic example**. Of 32 planned checkpoint-days, 17 have matching evidence and 15 remain unknown. Two complete episodes qualify. Both models miss the same three wet checks. Open the detailed breakdown or save the aggregate review. These are synthetic checks only.

**Review my forecasts** reads a current log or a selected export locally. Group days using separate weather evidence before scoring. Compare the original saved forecast with its fixed reference, keeping incomplete periods and observations already used in the same storm out of the main comparison. [Review instructions and results](docs/V60-RESULTS.md) · [Protocol](docs/V60-PROTOCOL.md) · [Arithmetic replay](scripts/replay60.ts). No new measured street skill or model promotion. For the full Python checks use `python3 -B -m unittest discover -s tests -p 'test_*.py' -v` in addition to the Node checks above.

## V5.9 · Intervention stress test

In **Simulation**, choose the hour and target area, then select **Run paired stress test**. Compare the current controls, drain clearance and clearance with at least 500 L/s under selected, lower-rain, higher-rain and compound-stress cases. Each case has its own current-control reference. Inspect adverse district and local outcomes even if total unmatched requests falls. Changes to the exercise withhold the old comparison and export until recalculated. Download the exact input snapshot and paired differences locally.

These are unweighted hypothetical cases, not calibrated prediction intervals or operational recommendations. V5.9 does not train a new rainfall model or change the physical simulator. See [protocol](docs/V59-PROTOCOL.md) and [results](docs/V59-RESULTS.md). For reproducibility, run `npx esbuild scripts/replay59.ts --bundle --platform=node --outfile=verification/replay59.cjs` and `node verification/replay59.cjs`.

## V5.8 · Pilot review

Open **Field checks → Pilot review**. In **Tharamani rain**, inspect August–September and the two missed high readings. Change the cost of a miss from four to six and check the difference between model detection and workload. No setting changes past forecasts. In **Drain survey**, choose the first three endpoints, zoom and export the survey worksheet. All assumptions together still leave 185 drawn segments unresolved. In **Planner records**, check a practice file saved in **Timed review → Planning trial**. It should be excluded from any human comparison.

See [the findings](docs/V58-RESULTS.md), [study design](docs/V58-PROTOCOL.md), [reproduction steps](docs/V58-REVIEW.md) and [pilot procedure](docs/REVIEWER-TRIAL.md). All three rainfall periods failed the acceptance criteria. Only aggregate comparisons are embedded. The owner authorized public-safe source and research evidence on 30 December. Source-data rights restrictions and private record boundaries remain. See the publication scope and leave private records, survey notes and trial files outside Git.

## V5.7 · Timed review

From **Field checks → Timed review**, choose **Morning rain**. The opening date shows a miss on 10 October 2024. Compare 26 September, then exclude condition 3. The resulting subset cannot measure detection. Switch periods and choose 1 December to see a missing report. Use **Export both periods** to review all methods and all 112 dates, including the reasons for gaps.

**Street & outlet** separates a street observation from a downstream reading. It requires a verified route, shared elevation reference and two measurement times to pair them. It never saves entered values. **Planning trial** runs a timed shelter exercise with a worksheet and a calculated comparison. Start with Practice. The two rounds repeat the legacy example under controlled assumptions, independent of current map settings. No live order or measured benefit is implied.

Read [the findings](docs/V57-RESULTS.md), [the frozen design](docs/V57-PROTOCOL.md), [replay instructions](docs/V57-REVIEW.md) and [reviewer guide](docs/REVIEWER-TRIAL.md). Both model comparisons failed acceptance. The separate V5.5 receipt and the private site are unchanged.

## V5.6 · Local evidence

Open **Field checks → Local evidence → Rain comparison**. Switch from the morning window to the same-date calculation to see the timing risk. Compare Alandur and all eight gauges. Under **Outlet paths**, check the traced path from W178_F5 through F2. Move outlet availability to zero, then select an unresolved reach. Only the former yields a zero path estimate. **Street outcomes** reviews up to 31 separate daily sheets against previously issued local forecasts and completed owner confirmations. No upload is stored. Missing records stay unscored. No private service is required or bundled with the offline exercise.

Read [the review](docs/V56-RESULTS.md), [the frozen test design](docs/V56-PROTOCOL.md) and [the replication steps](docs/V56-REVIEW.md). Neither primary rainfall period passed. Each observed gauge-day is counted once per method and comparison. The alternative timing is a sensitivity test. The earlier dated V5.5 research receipt is separate. Keep all private evidence separate from the source.

## V5.5 · Rapid rises

Open **Field checks → Rapid rises**. Compare the first rise with later days, switch the site and test period, and select a method to inspect missed events and false flags. Begin with Puzhal on 16 October 2024. **Street measurement** compares independent local depth with surveyed elevations. It accepts an optional connected outlet survey and keeps inputs in memory until you leave. The reservoir research cannot establish street depth. There are no new routing rules or alerts.

Read [the results](docs/V55-RESULTS.md), [source and replay instructions](docs/V55-REVIEW.md) and [the first locked protocol](docs/V55-PROTOCOL.md). All eight test windows are consumed. The prospective receipt is a separate private check. Never publish the private supplement. Use `node scripts/validate-artifact.mjs --offline` on a portable checkout. Full Worker validation requires the original hosting configuration.

## V5.4 · Next-day accuracy

Open **Field checks → Next-day accuracy**. V5.4 compares tomorrow’s 11:00 instrument reading with two frozen V5.3 estimates, the latest observed reading and a seven-day median. The study covers 419 matched site-days, including 88 at MGR Canal. No street depth or safety claims follow from the sensor estimates.

For a two-minute walkthrough, select **MGR Canal**, switch between the two periods, then choose **Padi Kuppam Canal** in the first period to inspect a loss. Try **Ambattur Lake** in the later period for missing evidence. Compare the large-change subset with all pairs and export the full study. The historical samples are already consumed.

**Try a reading** uses dated instrument data in memory. Supply 10:00 and 11:00 IST readings on a valid issue date and leave missing values blank. Use the indicated station’s native units. The method is frozen for that station. The export excludes entered readings. Neither calculator nor study changes the daily book, drill or routing.

See [V5.4 results](docs/V54-RESULTS.md), [pre-score protocol](docs/V54-PROTOCOL.md) and [replay instructions](docs/V54-REVIEW.md). The original **Sensor study** tab retains the V5.3 results. Run `npm run verify:data` to check data identity and matched comparisons without the raw archives.

## Field checks in V5.3

Open **Field checks → Sensor study**. Choose Ganesapuram and compare all days with the ≥25 mm dates. Change the period to see why the only average improvement did not qualify. The six Chennai instruments share one regional weather signal. Each has its own reading scale. This lab does not infer centimetres of water above a road.

Open **Drain stress test** at the default H+3 in Velachery. Compare the road exclusions with the shelter shortfall, then map the changes. The same people request shelter in all three cases. Check the estimated full-section flow, assumed availability and outlet path before discussing a reach.

Use **Street reports** to review a completed day at a fixed checkpoint. The starting copy may have no prior forecast. In that case, inspect evidence quality only. Use the empty CSV locally, keep original sources and anonymous IDs private, and never infer that a missing report means dry. The preview writes nothing to the book. Leave the tab to clear it.

See [V5.3 review](docs/V53-RESULTS.md), [pre-score protocol](docs/V53-PROTOCOL.md) and [raw replay instructions](docs/V53-REVIEW.md). For the Python test suite, run `python3 -B -m unittest discover -s tests -p 'test_*.py' -v` from the project root. The offline release and unit tests require no raw external records.

## Accuracy lab in V5.2

Select **Accuracy lab → Airport rain** and switch between the two cutoffs. The 20% screen detected 65 of 101 rainy windows with 87 false alarms. The grouped reference detected 64 with 89 false alarms. **Tharamani gauge** shows the much harder 25 mm daily test and missed heavy rainfall. **Street checks** compares the same 379-cell inspection budget with and without a location margin. **Field evidence** compares attributed outcomes with original probabilities without altering the book. No experimental model was promoted.

Read the [owner review](docs/V52-RESULTS.md), [protocol](docs/V52-PROTOCOL.md) and [additional study and reproduction notes](docs/V52-REVIEW.md). The desktop and phone layouts support offline historical review. The private site and its records are separate. Check all archive parsers with `python3 -B -m unittest discover -s tests -p 'test_*.py' -v`. The npm check now includes the frozen map comparison in `npm run verify:accuracy`. Raw data are optional for software tests.

## Decision review in V5.1

Start with **Decision review → 21 Oct 2026**. The traffic test alone would have kept normal trips. All twelve variants miss the separately reported AGS Colony waterlogging. The result is withheld. Compare the 23 October schedule and 2 November precaution. Try **100 mm stress test → Open on map** for a separate hypothetical case. Use **Export case** for the comparison and sources. The 2015 timing check compares documented state contact with the cited rescue notice guideline.

In **Learning results**, inspect one of the 219 delayed Chennai corrections and the separate Kochi trial. Held-out errors remain visible. No new classifier, historical outcome or school decision enters the operational book. Read [V5.1 findings and replication](docs/V51-RESULTS.md), [first protocol](docs/V51-PROTOCOL.md) and [second protocol](docs/V51-REVIEW-PLAN.md). Run `npm run verify:history` for the full archive comparison. Use `python3 -B -m unittest discover -s tests -p test_history51.py -v` for seven standard-library checks. The default offline run needs no Python.

## Two-minute review

1. Keep the 120 mm storm at H+3. Open **Compare drainage**. As drawn gives 2,846 unmatched requests. Adding 67 hypothetical links gives 2,792 and changes 24 individual road exclusions. The original V4.1 option reproduces 3,056. Verify the assumed background drainage first. Setting it to zero in the as-drawn case gives 4,203 unmatched.
2. In **Drains**, choose **Locate highest return** to see where the downstream network needs checking. Follow another branch or select a reach from the list. Choose **Access** to inspect mapped exclusions. A missing continuation cannot establish flooding or safety.
3. Reset the drill and compare assumptions. In the V5 as-drawn scenario, clearing the assumed Vijaynagar blockage and pumping at 500 L/s from the start changes the gap from 2,846 to 2,372. Both are simulated.
4. Review area assignments and compare school and office travel reductions. Change relief, capacity and drainage assumptions in Inputs. Briefing downloads a draft with the exact controls.
5. In Validation, reveal a real two-hour channel change. Compare the errors with simple baselines. Forecast log stores dated weather pairs and learns only from verified checkpoint outcomes. Load tomorrow uses the first successful paired forecast for that local date. A later model estimate is kept separate from ground truth.

Read the [V5 scenario report and numerical checks](docs/V5-RESULTS.md) and [frozen protocol](docs/V5-PROTOCOL.md). The named drain network stores water in individual reaches. The daily book continues to issue and replay V4.1 to keep the record comparable. Switch to V5 on the same weather to try a new scenario. No score or observation changes when switching models.

V4.1 introduced provenance references, date and book-integrity gates, and append-only outcome correction or withdrawal. Frozen old predictions and numerical model files are preserved. See [current status](docs/STATUS.md) and the [competition audit](docs/evidence/SCORECARD.md).

Read the [earlier model validation report](docs/FLOW-RESULTS.md), [daily procedure](docs/DAILY.md) and [source credits](data/flow/SOURCES.md). This is not an alerting or routing authority. Never use the server's shared service boundary on a public site.

## Earlier builds

Open #district for Sholinganallur, #velachery for the original Velachery pilot and #classic for the fictional routing drill. The following notes describe past releases.

## CrisisRoute · Sholinganallur district exercise

**Fictional exercise only. Do not use for emergency navigation.**

CrisisRoute 0.3 helps a district team explore how rain, travel demand, road closures and limited shelter places interact. It shows which assumptions drive a proposed response and lets reviewers replace estimates with anonymous field reports. No location tracking, account, API key or dispatch system is built into the exercise. The hosted review remains private.

## First review

1. Open the downloaded **CrisisRoute-V3.html** in a modern browser or use the private site. The default is a manual storm. Select **Validation** first. On two held-out maps the model found 16.0% and 69.2% of reference cells, with respective map precision of 15.9% and 3.9%. It cannot decide whom to evacuate.
2. In **Operations** move through 48 hours. Choose the map search for a listed area or coordinates inside the Sholinganallur box. Try OMR north at hour 12. Enter a different transfer headcount. Select **Checks** and click a land cell to mark a report or relocate an exercise hub. Manual changes persist across the timeline and source changes. Save your scenario before leaving the view.
3. Choose **Roads** or click a road in **Access**. Simulate a closure. Inspect the route changes and the shelter gap together. In **Centres** choose a practice site and try adding 50 places. **Supplies** shows assistance, food, drinking water, fleet and distribution assumptions.
4. Choose **Compare travel**. Switch school or remote work assumptions, compare people and vehicle trips, inaccessible journeys and shelter gaps. Test 75%, 100% and 150% of rain. Zero scaled by any percentage is still zero. Try a manual high-rain case when exploring a missed warning.
5. **Tomorrow’s rain** requests GFS and ECMWF for the fixed pilot coordinate and tomorrow in IST. Check the date and each total. If the request fails the prior scenario stays in place. **Inputs** supports a dated raw JSON response, scenario replay, percentages, trip limit and strict road exclusions. **Briefing** downloads a draft for review. Nothing is sent to the public.
6. [Review, model, tests and limitations](docs/P3-RESULTS.md) · [Protocol and iterations](docs/P3-PROTOCOL.md) · [Source credits](data/south/SOURCES.md) · [Population](data/south/POPULATION.md). All 0.3 scenarios use the 2025 projection. The old exercises are still available through the footer.

## Verification summary · 27 December 2026

Across staged runs, 58 distinct automated unit and scenario checks passed, including 24 new synthetic stress configurations. Nineteen legacy browser workflows passed. The first five district browser checks exposed duplicate status text inside a closed dialog. That was fixed and all five passed with new synthetic inputs. Earlier test setup errors involved an asynchronous download path and a JSON dependency in the browser fixture. The final type-check, offline build and clean installation succeeded. A real Open-Meteo JSON import matched an independent total. The direct online request passed in a temporary Chromium test profile with the environment’s configured proxy and certificate bundle, after the default test browser failed to connect. Seven viewport widths from 320 to 1280 pixels were checked for horizontal overflow. These are software checks. The historical findings above are separate.

See **Run the prototype** below to build from source. A local development server starts at the address printed by npm. Optional V3_SHOTS should point outside the repository. The release contains embedded third-party licence notices. Keep the private evidence folder out of version control.

## Previous exercise · Velachery

Select the Velachery footer link or open #velachery. The following notes describe that earlier exercise.

CrisisRoute 0.2 helps a district planning team answer a specific question. If road access changes over a day of rain, when will adding relief places help and when will the team need another access plan? The pilot uses real mapped streets, buildings, a terrain proxy and archived data. Every request, site and travel assumption is for practice. It sends no alerts.

## Review this build in two minutes

1. Open the Velachery view. For the hosted version use the private link shared with the reviewer. The 4 December 2023 replay starts at hour 24. Of 1,000 practice requests, 340 lack a place even though 330 places are unused. Click Vijaynagar to see why none of the four centres is reachable in the model.
2. Choose **Access by hour** under the map. Choose the change at **hour 14**, then **View hour 14 on map**. Coverage is 670. Open **Centres** for alternatives. Set Centre B to 310 places instead of 260. Coverage rises to 720. Change the replay to hour 22. Coverage drops to 660. At hour 22 the original 260 would also cover 660. The simulated bottleneck has changed.
3. Reset. Inspect **Roads**, close a street group or add a delay. Select a street on **Routes** or a point on **Exposure**. The magnifier accepts a listed area or a coordinate pair such as 12.978, 80.221. Only points inside this extract are supported. Use the fit icon to see the full boundary. A centre can be moved to a different street node for the exercise.
4. Switch to **2 Dec 2015** and **2015 reports**. Read the warning. Under the defaults, historical street flooding is missed. **Test reported streets** excludes cells near reports as a separate worst-case exercise. A zero count is never an all-clear.
5. In **Inputs**, compare 120 mm over 6 and 24 hours. Vary drainage, the trip limit or seating. **Fetch recent model** requests 24 complete model hours at a fixed point, when connected. The app checks the timestamp, units, location and completeness. Offline or invalid data leaves the exercise unchanged. The source is a model, even when recently refreshed.
6. **Briefing** previews a draft for internal review. Download the text and save the exercise JSON. **Load** restores a V2 case, recomputing the plan. Imported recent data is labelled unverified. Changes are held in memory. Save before switching to the original drill or reloading.

## Read before interpreting the numbers

- [Requirements](docs/PROTOTYPE2.md) and the [pre-build feasibility review](docs/FEASIBILITY.md) describe the decisions, rejected inputs and fallback options.
- [Method and observed results](docs/VELACHERY.md) includes a reproducible comparison, model assumptions and failure cases. [Layer sources](data/SOURCES.md) includes origin, modifications, licence terms and optional preparation. Keep data and licence notices with any copy.
- No street, shelter, house or travel time here is verified for operations. Flooding, traffic, vacant places and occupied homes cannot be inferred directly from the display. All time steps are separate snapshots. Test outcomes measure calculation and workflow correctness. They do not measure safety or lives saved.

## Run the prototype

The downloadable release is a single self-contained **CrisisRoute-V3.html**. Open that file in a modern browser. The app, data and fonts work offline. Only the optional weather refresh requires a connection. The source tree's index.html is the development entry. Build the release before opening dist/index.html directly.

For development, install Node.js 22.12 or newer with npm. The verified environment used Node 24.24.0 and npm 11.21.3.

```sh
npm ci --no-audit --no-fund
npm run dev
```

For a production build and automated checks, run the following after installing dependencies. The Playwright install command needs access to its browser download service. If Chromium is already available, set the CRISISROUTE_CHROMIUM environment variable to the path of a compatible executable and skip the browser download.

```sh
npx playwright install chromium
npm run check
```

The check command runs Vitest, type-checks the source, builds the offline file and runs the Playwright browser suite. Run `npm run build` on its own to produce dist/index.html. Set CRISISROUTE_HTML to the absolute path of another release file to run `npm run test:browser` against that copy. Set DRILL_RECORDS to a local directory outside the repository for optional test screenshots and sample downloads.

Set PILOT_SHOTS to a private directory outside the repository to capture V2 test images and sample downloads. The two example exports are written in the parent of that directory.

## Original drill · 0.1

Choose **Original drill** to open this independent schematic exercise. Its JSON format and allocation objective differ from the Velachery pilot. The sections below apply only to that original drill.

CrisisRoute is a tabletop drill for a facilitator and volunteers. A group can fill the nearest shelter and unintentionally take the only places another village can reach. Try the same road closure with two allocation rules, then investigate whether the constraint is access, available places or arrival order.

### The two-minute drill

| Try this in Riverbend | Nearest-first | Coordinated | What to notice |
|---|---:|---:|---|
| Start with every road open | 100 | 100 | There are exactly 100 places. |
| Close B–West using the 5 min label | 60 | 100 | B’s alternative to West takes 26 minutes. A takes all of East under the simple rule. |
| Set arrival order to B → A | 100 | 100 | Reserving East for B avoids the gap with the same roads. |
| Decrease West to 30 places | 90 | 90 | Reopening B–West adds no places. A ten-place increase at West restores full coverage. |
| Reset, then close both roads to West | 60 | 60 | Either reopening helps 40. More places at the inaccessible shelter help nobody. |

Open **Assignments** to see the split between villages, **Travel times** to inspect detours, or **What if?** to compare one change at a time. Each estimate starts from the same coordinated plan. Applying a change recomputes both plans. Undo returns to the previous state before another edit.

Use the guide to restart the demonstration. Pick **Pine Valley** to try a second network with two closed links. Only X can reach both shelters within 10 minutes. Nearest-first assigns six of seven people. The coordinated plan gives one place at each shelter to X, three at North to Y, and two at South to Z.

### Reproduce a result

Select **Export** to save a versioned JSON drill and a separate plain-text report. **Import** loads only supported inputs, validates the full scenario and recalculates. Invalid files leave the open drill in place. **Reset** restores the selected town or the last imported starting state. Page reload clears unsaved state. No sign-in, backend, location service or external data feed is needed.

Import [the example](examples/blocked-road.json) and compare the resulting report with [the saved report](examples/blocked-road.txt). Both use synthetic data.

Version 1 uses a JSON object with format `CrisisRoute`, version 1, and scenario. Values are whole numbers. A scenario has a short name, 1–12 villages, 1–6 shelters and up to 60 distinct, two-way links. Location IDs begin with a letter, can use ASCII letters, digits, underscores and hyphens, and must be unique across all nodes. Each ID has at most 12 characters. The arrival order names every village once. Counts range from 0 to 9,999 per location. Road times are 1–1,440 minutes and the inclusive time limit is 0–1,440. Maximum file size is 100,000 bytes. Other topologies use the road list in place of a preset illustration.

### How the calculation works

- Dijkstra’s algorithm finds the shortest open trips. The map is schematic. Only the labelled links count. Crossing lines are not junctions.
- Nearest-first processes villages in their chosen order. It fills available eligible shelters by time and then by ID.
- Coordinated uses a residual network and integer maximum flow. Each person takes one place. Extra paths can reassign a place if doing so increases coverage. Stable IDs make repeat runs deterministic.
- The preview tests each closed link and each possible ten-place addition separately. It reports ties and losses by village. A larger overall total can accompany a worse outcome for a village.

The simulation has fixed times and splittable groups. It does not represent traffic, flood evolution, households, accessibility needs, safety, cost or fairness. Several allocations may cover the same number of people. The solver has no objective for total journey time. Coverage is a count of simulated assignments. No field impact has been measured.

### Verification and project history

- [Verification record](docs/VERIFY.md) covers the checks run, a reproduced layout defect and remaining review limits.
- [Original plan](docs/PLAN.md) preserves the pre-build acceptance criteria.
- [Project instructions](AGENTS.md) explain the evidence workflow. Raw chat records remain private.
- The GitHub workflow under .github/workflows runs the check command and archives the HTML after success. Its hosted run is pending.

React, React DOM, Scheduler, Lucide, Inter and Manrope license notices travel inside the offline file in a template named license-notices.
