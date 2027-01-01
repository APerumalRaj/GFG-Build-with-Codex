# V6.3 · What should Velachery planners measure first?

1 January 2027 IST · CR-23 · Offline research companion · [Frozen plan](V63-PROTOCOL.md) · [Noon study](V63-NOON.md)

**Decision.** Check surface flow paths and outlet conditions before relying on a single shelter estimate. Keep the learner on hold. Removing downhill flow completely is a stress test and would be an unrealistic description of field conditions. The size of that change does not establish how likely it is. No local water-depth calibration, warning or routing authority follows.

## Two-minute inspection

1. Open the V6.3 HTML offline. At H+3 on the reference storm, 2,846 simulated shelter requests are unmatched. Select **Downhill flow off**. The count drops to 16. Switch to H+6. The same change now adds 6,568 requests. Check which local gaps grew. The modeled contribution of surface transfer changes over time.
2. Choose **Outlets shut**. At H+6 the reference gap of 9,110 becomes 9,942. Compare excluded road segments and water stored. The outlet control also changes the unmapped background flow assumption. A road exclusion is a scenario rule.
3. Choose **Dry control**. All district gaps and changes are zero. Select **Export comparison** to inspect the original settings, all five hours and seven contrasts for this storm, the volume ledger and the historical experiment. No requests to a weather or book service are needed.
4. Read the **Research hold**. Compare the noon model to both the last reading and a constant zero. The model flags far more rises than are present in the records. Keep software reliability separate from field skill.

## Modeled shelter sensitivity

Unmatched requests in the unchanged as-drawn geometry. The reference peak is delayed. All other profiles are specified in the plan and padded with zeros. Prior rain is 24 mm unless explicitly removed.

| Constructed profile | H+3 | H+6 | H+12 | H+24 | H+48 |
|---|---:|---:|---:|---:|---:|
| Reference · 120 mm over 6 h | 2,846 | 9,110 | 394 | 93 | 93 |
| Early burst · 76 mm | 6,814 | 1,535 | 93 | 93 | 77 |
| Two bursts · 94 mm | 0 | 0 | 1,280 | 93 | 77 |
| Steady · 153 mm over 18 h | 0 | 1,402 | 2,522 | 93 | 93 |
| No new rain | 0 | 0 | 0 | 0 | 0 |

Changes from the reference, in requests. A plus sign means additional unmet requests.

| One change | H+3 | H+6 | H+12 | H+24 | H+48 |
|---|---:|---:|---:|---:|---:|
| Shut mapped inlets | −278 | −162 | +29 | 0 | 0 |
| Add inferred links | −54 | −107 | +14 | 0 | 0 |
| Clear assumed local blockage | −94 | −45 | −2 | 0 | −16 |
| Suppress downhill surface transfer | −2,830 | +6,568 | +14,771 | +10,273 | −93 |
| Remove water-body storage | +22 | +11 | 0 | 0 | 0 |
| Shut outlets and background drainage | +1,357 | +832 | +398 | 0 | 0 |
| Set prior rain to zero | −412 | −141 | −60 | 0 | 0 |

All 40 runs produced 49 snapshots each. Reconciliation used cumulative rain less infiltration, pump removal, boundary flow, drain discharge and remaining storage, including water still in pipes. The largest absolute residual was 0.00000265 m³ or less against a 0.01 m³ limit. A failed check suppresses results. Conservation tests arithmetic. Drain connectivity, terrain resolution, pond storage and household behavior still need field measurements. A smaller simulated gap can reflect a change in modeled exposure or access. It does not establish a safer intervention.

## Historical measurements and model decision

Source archive and SHA-256 pins in [sources53.json](../scripts/sources53.json). The files are from Chennai DSS via CashlessConsumer / UngalSoththu. Mambalam Canal, CIT Nagar and Anna University gauge CHNZ13SRG03 are 2.393 km apart by the registries. Shared catchment and availability at issue time are unverified. The canal is outside the street exercise. The archived units and datum have no validated conversion to road depth. The input gauge stops on 17 February 2026.

| Clock from 11 am IST | Fit · 15 Sep–31 Oct 2025 | A · 5 Nov–31 Dec 2025 | B · 5 Jan–24 Apr 2026 |
|---|---:|---:|---:|
| 1 pm primary · complete days / planned | 2 / 47 | 0 / 57 | 0 / 110 |
| Noon exploratory · complete days / planned | 28 / 47 | 55 / 57 | 38 / 110 |
| Noon targets recorded as zero among complete days | 20 | 49 | 34 |

At 1 pm both test periods have zero valid target readings. No fitting or score was possible. The separate noon target was chosen after a timestamp-availability audit. The noon training and test windows were fixed before scoring, but the archive and rain periods overlap earlier work. The 93 held days are not a count of independent storms. No missing value was filled with zero.

Mean absolute error in the instrument's own units. Lower is better. Feature omissions retain the same complete days. The primary comparator carries the 11 am reading forward. The candidate estimates a change with ridge regression. No feature omission was promoted.

| Noon comparison | A · 55 days | B · 38 days |
|---|---:|---:|
| Last reading | 0.513636 | 0.538421 |
| Full model | 0.416534 | 0.399578 |
| Without current level as a predictor | 0.513871 | 0.561878 |
| Without hourly change | 0.361559 | 0.330414 |
| Without daily change | 0.422787 | 0.395976 |
| Without lagged rainfall | 0.500205 | 0.516512 |
| Follow-up only · distance to constant zero | **0.158364** | **0.127632** |

The registered noon screen passed against persistence. Error fell 18.9% and 25.8%. Both periods together have seven observed rises. The full model flagged all seven, with 42 and 27 false rises. Persistence flagged none. A rise here means any positive change at the gauge. It is not a flood event. On the 17 and 2 days with positive D−2 rain, errors were 0.3954 versus 0.5500 and 1.0600 versus 1.0600, respectively.

**Reason for the hold.** After scoring, the high zero count motivated an additional diagnostic. A constant zero was closer than either method in both periods. This diagnostic was selected after seeing the data and has no deployment status. Sensor zero may represent a true level, a device floor or missing information. The meaning is unresolved. Confirm it with the provider before collecting a fresh wet-season sample with issue times and independent street outcomes. A neighborhood-specific operational forecast remains unverified.

## Reproduce

Use Node 24 and the existing lockfile. The HTML build uses the recorded aggregates. The independent archive replay requires authorized copies of awlr_44, awlr_waterlevel, srg and srg_rain as Parquet files in one local directory plus pandas, PyArrow and NumPy. The scripts check input hashes. Do not place the raw files in the repository.

~~~sh
npm ci --no-audit --no-fund
python3 -B -m unittest discover -s tests -p 'test_*.py' -v
npm run check
node scripts/validate-artifact.mjs --offline
node scripts/release-proof.mjs verification/release.json
node_modules/.bin/esbuild scripts/replay63.ts --bundle --platform=node --outfile=verification/replay63.cjs
node verification/replay63.cjs
python3 -B -m scripts.canal63 "$RAW" > verification/stage63.json
cmp verification/stage63.json src/flow/canal63.json
python3 -B -m scripts.crosscheck63 "$RAW"
~~~

The cross-check uses a separate timestamp pivot and augmented least squares. It matched all 36 metric groups and both additional diagnostic values. The final artifact is dist/calibration63.html. Earlier builds are dist/index.html and dist/field62.html. See [data sources](../data/flow/SOURCES.md) and [distribution review](evidence/PUBLICATION-SCOPE.md). No private data or observed household locations are needed.

## Verification record · 1 January 2027 IST

The clean checkout of 778dbab passed 78 Python tests, 10 closure checks, 225 Vitest tests and 84 browser workflows. The prior clean build at a68ad20 was retained separately. Replays 59, 60 and 61 matched earlier results byte for byte. The five-profile V6.3 replay and the source-based study matched their recorded results. A separate check of the delivered page at five viewport widths compared all 175 displayed district changes to both the export and the scripted replay. All 25 local totals reconciled. No external HTTP requests, page errors or web storage entries were observed during that exercise.

| Clean HTML | SHA-256 |
|---|---|
| index.html | `48a8e26e4d3dfdb9fdd5fbf5cea9c0739c2b40f126c8abccf442d4dd71ac3956` |
| field62.html | `0f59b83f838d16c01bef6be7773649caaa1ad81fcad3b9fbc6818a523415f83e` |
| calibration63.html | `bbc5d774115310f5186297d1f665c24ee6f29c81523099581681d517f56f4e7a` |

These are local verification records. Check the GitHub Actions run against the exact branch revision separately. The existing workflow uploads the V6.1 demo. The additional companions are built and exercised in CI, with a separate local identity check.
