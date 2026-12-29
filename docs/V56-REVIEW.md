# CR-13 · Review and follow-through

Rainfall protocol 6a661e1 and executable freeze dadfd30 preceded first scoring. The morning comparison gave 16/64 heavy-rain detections for one regional estimate, 23/64 for local fine IFS and 21/64 for the adaptive estimate. False flags were 24, 27 and 25. The adaptive mean absolute error was higher than fine IFS in B. Neither primary period met the joint gate. Stress period C had only three positives on one date. The alternate reporting window and lead time reversed the detection ranking. Preserve the same dates, parameters, ambiguity and negative results. Do not tune them. Retire all three blocks including the sensitivity calculation.

## Follow-up acceptance

1. Verify the original GCC-derived node and conduit records for the complete eligible as-drawn set. Recheck endpoints, grades, direction, widths, lengths and outlet membership outside the crop. A single trace illustrates a constraining section, not a sum of independently available capacities. Do not connect inferred extensions, assume backflow or modify the simulator. Surface any ambiguous placement, disconnected endpoint and branch. No surveyed drawing verifies current condition.
2. Provide a read-only, multiple-day street review using existing issue stamps, stored forecast scores, timestamped owner evidence and original report CSVs. Cross-check an independently referenced measurement at a fixed checkpoint against a completed book result. Require different source references, correct chronology, matching status and consistent markers. Withhold withdrawn, reused, unobserved, inconsistent and unsupported conditions. Recompute the original learner from only labels available before each issue. Compare issued probabilities with the fixed baseline. Keep privacy boundaries and distinguish software tests from real field review. This does not independently authenticate the owner or sources.
3. Add an independent numerical replay, data validation and offline browser acceptance. Inspect controls, empty groups and absent evidence. Preserve the original pending V5.5 study without accessing the live service.

## Checks and interpretation

The app build is d9f2624. This is a second-pass self-review. No outside reviewer took part. A separate calculation in scripts/reference56.py assigns hours by parsing timestamps instead of taking fixed index slices. It compares pooled and station-level metrics to the saved data, with absolute tolerance 1e-10 for the means. scripts/pairs56.py then compares the two calculations at every date and station, requires equal flags and recalculates the intervals using lists of individual errors instead of grouped sums. The tolerance for individual predictions and bounds is 1e-9 mm. We obtained agreement for 12,096 values (1,008 records × 6 methods × 2 alignments) and all 24 paired intervals. Recalculating the same records does not create more evidence of forecasting skill.

- Private pairs.log records six ordered full prediction digests. Both methods read the same underlying public observations. The archive is necessary for an independent numerical replay. The digest permits exact checks without including station records in the source. Keep the prior V5.5 prospective study separate.
- scripts/verify56.mjs checks identities of grid requests, observed coverage, methods, aggregated errors and counts, logical constraints, criteria and outlet reachability. A changed adaptive hit count in a disposable copy failed these checks even with the checksum layer bypassed. The full manifest is also checked by the automated pipeline.
- scripts/outlets56.py checked the entire eligible local set against the original dimensions and full directed graph, including continuations outside the exercise area. It matched the three links W178_F5→F2, W178_F2→F1 and W178_F5→F3. The route through F2 reaches F1. F1's position comes from matching the invert level. Confirm the junction and outlet in person. The marked outlet at F3 has a direct identifier match. The counts here require a usable, descending unflagged reach and exclude a reach starting at an outlet. The earlier broader drainage inventory used a different eligibility rule.
- First UI run passed four cases. The remaining case failed while Node imported JSON for the browser fixture. Replaced direct internal imports with the offline app's Load tomorrow, Forecast log and Street reports screens under a controlled clock and synthetic weather. Verified two exported daily CSVs, later labels, one prior learning update, stale and oversized input rejection, reset, zero web requests during review and unchanged browser storage. Synthetic inputs did not enter the science results.

## Optional scientific replay

From the repository root with CPython 3.12.16 and PyArrow 25.0.1, use a new working directory outside the repository. The example uses a fresh directory under the system temporary directory. The two pinned survey files are from the GCC SWD extraction credited in data/flow/SOURCES.md. For an existing permissioned copy, use the 28 filenames in scripts/sources56.json and omit --fetch.

~~~sh
set -eu
work="$(mktemp -d)"
python3 -B -m scripts.local56 "$work/raw" "$work/local.json" --fetch
cmp "$work/local.json" data/flow/local56.json
python3 -B -m scripts.pairs56 "$work/raw"
url=https://raw.githubusercontent.com/reclaimchennai/chennai-swd/24d32e720368494b50b6fa617e5903a4d4a1aa46/as_drawn/geojson
for kind in nodes conduits
do
  file="swd_${kind}_as_drawn.geojson"
  curl --fail --location --output "$work/$file" "$url/$file"
done
python3 -B scripts/outlets56.py "$work" "$work/paths.json"
cmp "$work/paths.json" data/flow/outlets56.json
~~~

Reproduction used existing external caches. An unchanged forecast response with different generationtime_ms is allowed by the normalized hash. Other content changes must stop verification. Do not disable Python assertions. Do not overwrite an earlier artifact or update a pin just to get a pass. Retrieval may be rate-limited or unavailable. The normal software checks use the included aggregate data and need no download of these inputs.
