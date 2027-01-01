# V6.4 · Can a reviewer spot the neighborhood that loses coverage?

1 January 2027 IST · CR-24 · Software results and facilitator answer key

**Keep this key away from new participants.** Use [the facilitator guide](V64-FACILITATOR.md) and the standalone planner page. The protocol was [recorded before implementation](V64-PROTOCOL.md). V6.1 remains the competition demonstration.

## What is verified

The new offline companion runs a timed worksheet and an assisted comparison in two different simulated cases. Desktop and narrow-screen exercises tested consent, withdrawal, score withholding, answer locking, file validation and exclusion of practice. There are **zero independent participant pairs** in this record. Improvement in human decisions or speed remains unknown. Nothing in this trial verifies street conditions.

## Two-minute demonstration

Open the offline file, leave **Practice** selected, choose sequence 4 and start. The calculated first case shows a district reduction. Read the area rows for two local increases. Expand the work and school comparison, then check the difference between modeled access and staffing. Lock your answers or leave them blank to demonstrate missingness. Complete round two to reveal scores. Save a practice file and open it in **Review records**. One practice file produces zero eligible pairs. Clear the session and remove the temporary download when finished.

## Locked key

The same as-drawn H+3 simulation drives both case types. For each, the worksheet provides raw requests and placements. The assisted display adds subtraction, signed changes and provision totals. Both show the same access and occupancy limitations. No clock starts while a facilitator selects a sequence.

| Question or check | A · Reference | B · Restricted outlets |
|---|---:|---:|
| Rain over six hours | 120 mm | 144 mm |
| Current requests less placements | 3,836 − 990 = 2,846 | 7,456 − 495 = 6,961 |
| Clearing only, unmatched | 2,752 | 7,152 |
| Clear plus 500 L/s pump, unmatched | 2,372 | 6,802 |
| Signed change from current | −474 | −159 |
| Areas with larger gaps | Baby Nagar +260, AGS Colony +11 | AGS Colony +135 |
| Current movers × 3 meals × 2 days | 6,395 × 6 = 38,370 | 12,428 × 6 = 74,568 |
| Current requests with no usable center within 25 minutes | 588 | 1,973 |
| Commute trips without a route, current → combined | 477 → 242 | 675 → 801 |
| Current assumed overloaded segments, normal → reduced travel | 92 → 24 | 96 → 38 |

A district improvement can coincide with a local loss and a larger number of trips without a route. The two remaining scored answers require field and official verification of roads and treating staffed, accessible shelter capacity as unknown. The optional priority question has no correct answer. A positive simulated shortage entered as zero is a missed shortage. A false negative in the area task means omitting a neighborhood with an increased gap. An extra selected area is a false positive. An unanswered area question is missing. Selecting **No areas** is an explicit answer.

## Assumptions that require local verification

| Input | Basis in this rehearsal | Before real use |
|---|---|---|
| Population and buildings | GHS-POP 2025 projection, 189,931 residents rounded within the exercise footprint. Exposed mapped footprints intersect a flagged cell. | Check local occupancy, visitors, daytime movements and field depths. No occupancy estimate follows from a building outline. |
| Commute and routes | 1,600 office and 450 school trips. Alternate demand is 800 and zero. Loads reflect the existing road-class rules. | Verify time-specific counts, transport modes, actual closures, congestion, route safety, employer and school occupancy. |
| Capacity and access | Four fictional sites. Capacity is halved in the compound case. Isolation tests path eligibility before allocation. | Verify open status, current free places, mobility support, vehicles, staffing and accessible routes. |
| Provisioning | Three meals and three litres per modeled mover per day for two days. These are scenario assumptions. | Confirm local requirements, actual people present, duration, inventory and resupply. |
| Water movement | As-drawn connectivity and assumed availability. Case B changes rain, blockage, outlet conditions and capacity together. | Confirm measured conditions. Case differences cannot identify any single cause. |

The [map and population credits](../data/flow/SOURCES.md) and [projection limitations](../data/south/POPULATION.md) apply. No new external data, authenticated outcomes, deployment, book access, model training or official decision was used. The historical learner remains on hold.

## Replication

Use Node 24, the lockfile and a compatible Chromium. Run from the project root.

~~~sh
npm ci --no-audit --no-fund
python3 -B -m unittest discover -s tests -p 'test_*.py' -v
npm run verify:planner
npm run check
node scripts/validate-artifact.mjs --offline
node scripts/release-proof.mjs verification/release.json
~~~

Open dist/planner64.html. The focused delivery check accepts CRISISROUTE_PLANNER_HTML pointing to the local delivered copy, then run the Playwright tests in tests/planner64.spec.ts. The independent browser exercise reads all table values, calculates expected local increases and compares the exported grades using automated practice only. An unchanged release digest, a valid record and a passing build establish different things. None can certify a participant.

## Software verification · 1 January 2027 IST

Clean functional revision b3d04be. Node 24.24.0, Python 3.12.16 and headless Chromium 143.0.7499.0. Python discovery passed 78 tests, the release checks passed 10, Vitest passed 233 and Playwright passed 88. The focused tests are included in these totals. The frozen HTML and data input checks passed. The V5.9 through V6.3 replays matched earlier references. The V6.3 archive calculation used the same consumed dates for reproduction only.

The two original case tables and all 512 combinations of area selections across the two keys were checked. The review reproduced and corrected an erroneous practice consent flag and a browser pattern that initially admitted malformed signed input. The four focused workflows passed again on the delivered HTML. All four sequence orders completed in automated Practice, with each case shown in both worksheet and assisted views. All eight tables of local effects matched the independent reading of the case file. Four practice records yielded zero eligible pairs. There were no external HTTP requests, script errors or local/session storage entries during that check. Widths were emulated, not tests of physical phones.

| Offline build | SHA-256 |
|---|---|
| index.html | `48a8e26e4d3dfdb9fdd5fbf5cea9c0739c2b40f126c8abccf442d4dd71ac3956` |
| field62.html | `0f59b83f838d16c01bef6be7773649caaa1ad81fcad3b9fbc6818a523415f83e` |
| calibration63.html | `bbc5d774115310f5186297d1f665c24ee6f29c81523099581681d517f56f4e7a` |
| planner64.html | `fc4db52fc69bccd301bf2258db7ba2e07d5dbc44af42308255cf1653143c0758` |

The [CI workflow](../.github/workflows/ci.yml) builds and exercises all four pages. Its uploaded demo is the V6.1 index. Verify the actual Actions result separately on the exact research branch commit. The private handoff carries the new planner file, recovery and delivery evidence. Keep the V6.1 standalone demo for judging. Earlier research companions remain separate.
