# CR-15 · Verification and replay

Original code ab96535. Commit 6e7e494 predeclared the comparisons. Commit 588dc90 fixed the analysis before opening the scores. A workspace interruption occurred during a public download. The collector skipped the first 81 files already present and kept the same dates and model. No score was inspected while selecting those inputs. An optional one-off attempt at the still-open public V5.7 airport interval encountered an HTTP error. No receipt was created. No change to the separate V5.5 record or forecast service.

## Network finding

A fresh read of both GCC-derived files using the existing pinned parser reproduced all 299 node references, 188 eligible reaches and three paths from drawn reaches to marked outlets. One of the 68 hypothetical links starts at an outlet and is excluded, as in the simulator. The reverse traversal in scripts/reference58.py found that even all 67 remaining links together leave only the same three drawn reaches with paths. The count of all connected links can include assumed links themselves. It is a different denominator.

To help decide what to survey next, count the distinct upstream drawn reaches still lacking an outlet for every unresolved terminal in the selected graph. A branch may point to several terminal checks. Take the union of reach IDs when combining checks. Never claim an unverified exit, direction, capacity, field placement or flood reduction. This diagnostic was added after inspecting graph coverage and cannot change the rainfall screen. A network what-if changes only the read-only illustration. Real placement and flow require independent surveying.

A city disaster plan request returned 503. The older inventories remain insufficient for a marker-specific dated flood and complete dry interval with downstream evidence. The NWDP gauge has a separate purpose. No personal details from municipal records, original measurements, source downloads, volunteer data or history dumps are included in the app.

## Outcome review before spatial diagnostics

Opening the scores at f009b47 yielded 14 reports at or above 25 mm among 196 tested days, including three at or above 65 mm. The fixed V5.7 fit caught ten and raised 33 false flags. The delayed correction caught eight and raised 23 false flags. Both missed two of the high readings in B. Both methods remain experimental. No weight or date adjustment. The reference solver independently matched counts, losses, calibration-bin support and weekly intervals.

For diagnosis only, inspect how often a simultaneous reading at nearby Meenambakkam also reaches 25 mm on those 14 and three days, separately for the missed cases. It may detect broad spatial disagreement. It cannot establish a measurement error, replace an observation or prove local flood depth. This post-result check is descriptive. A user-adjustable cost comparison will keep the original 4-to-1 loss, frozen classifications and failed acceptance decisions intact.

## What the extra checks found

The second site reached 25 mm on 11 of the 14 qualifying days, including all three high days and both high misses. On the remaining three dates the second site was below the threshold. No data were relabelled. Treat shared storms, spatial variation, uncertain clocks and possible common source lineage as reasons to seek better evidence. The second gauge cannot decide whether an individual reading or model is correct.

The raw sum of upstream counts over the assumed network is 190. Five duplicated memberships reduce it to 185 distinct unresolved drawn reaches. The default top three checks cover 13 distinct reaches. All assumptions produce a different ranking and cover 22 at its first three stops. Combining lists across scenarios would be misleading. Changing assumptions clears the shortlist. A highlighted trail is one way to reach a selected terminal. It is neither an evacuation path nor proof of discharge.

## Reproduce the results

The normal application works offline. From a clean source extraction with Node 24, run the README checks, including Python discovery. The optional numerical check below uses Python 3.12 and NumPy. Use a new directory outside the repository. Supply permitted copies of the exact files in scripts/sources58.json or add `--fetch` to the first command to request missing public files where allowed. The manifest pins two unmodified CSVs and 245 forecast JSONs, normalized only for serialization and the volatile generationtime_ms field. A changed upstream resource must stop replication. Keep the original manifest. No raw inputs are shipped.

~~~sh
R="$(mktemp -d)"
# Put the two CSVs and forecasts/ under "$R/raw", or use the optional --fetch.
python3 -B -m scripts.local58 "$R/raw" "$R/study.json"
cmp "$R/study.json" data/flow/study58.json
python3 -B -m scripts.reference58 compare "$R/raw"
python3 -B -m scripts.spatial58 "$R/raw" "$R/paired.json"
cmp "$R/paired.json" data/flow/spatial58.json
# Place the original swd_nodes_as_drawn.geojson and swd_conduits_as_drawn.geojson in "$R/drawing".
python3 -B -m scripts.reference58 network "$R/drawing" "$R/links.json"
cmp "$R/links.json" data/flow/links58.json
~~~

The second solver uses the same archived events. It checks the arithmetic of the six-method comparisons, calibration counts and weekly sampling intervals. The drawing step first reconciles the documented V5.6 geometry against both complete source files using scripts/outlets56.py. It then traverses backwards from marked outlets and checks each single addition and removal. See V56-REVIEW.md and data/flow/SOURCES.md for the source lineage. Rebuilding a past result cannot provide a new independent test.

## Failure record and corrections

- The initial missing-module tests for local58 and audit58 failed before their implementations existed. The focused runs then passed. Preserve red-local, green-local, red-audit and green-audit logs.
- A first exploratory console total multiplied missing Brier values by sample sizes and displayed zeros for the two hard triggers. The stored study has nulls. totals-checked.log supersedes that console display. The app renders a dash, never a perfect score. Altering the aggregate to remove three misses in an isolated copy was rejected by the logical checks in tamper.log.
- The first browser pass used a partial label that matched both consent and file choice. Exact matching fixed the test. A screenshot showed the map inherited generic SVG icon dimensions despite passing the page overflow check. After adding rendered-size checks, the original failed at 18.23 CSS pixels wide. Scoped map sizing fixed it. See map-size-before.png, ui1.log, ui2.log, ui3.log and screens/v58-drain.png. Exported worksheets now carry the approximate drawn positions with blank fields for validation.
- Five focused Chromium workflows passed at a8f8d5f. The upload test uses generated examples in memory. These test the rules only. Permission and role are self-declared. A consistently fabricated record can look valid. Files are never incorporated into training. No human trial is recorded.

No real alert, new forecast receipt, hosted CI or deployment can be inferred from these local checks. The export excludes owner configuration. Validate it with `node scripts/validate-artifact.mjs --offline` after building. The full hosting checkout can additionally validate its Worker structure without contacting the owner service.

## Additional survey verification

A separate forward traversal checked each original segment against every terminal it could reach, on the drawing, all assumptions and 256 deterministic combinations using seed 5803. Across the 258 graphs it checked 29,254 endpoint memberships, path continuity and endpoint coordinates. The distinct upstream sets agreed with the app and all endpoint locations fell inside the map. See survey-check.cjs and survey-reference.log in the private supplement. These are repeated calculations on the same geometry, never 29,254 field observations.

## Clean package finding

The first byte comparison failed even though the build and tests succeeded. Vite also embeds data/flow/SOURCES.md after the application. The main build predated that last documentation edit. The extracted build had the updated credits. A byte comparison verified that the only difference was exactly 1,478 bytes of additional escaped notices inside the inert template. scripts/validate-artifact.mjs now verifies all five source credit files in the offline HTML. It rejected the stale artifact, then accepted the rebuilt HTML matching the extracted version. Preserve the initial failure in clean-before-notice.log and use release.json for the corrected artifact. No executable, prediction or test fixture changed in the HTML.
