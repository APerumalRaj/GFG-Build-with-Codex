# CR-14 · Release review

## Frozen inputs

The current comparison uses a single Chennai airport report type. The predeclared target in 7ac93de is the original report code. d7c7efe locked a one-feature comparator and three-feature candidate using 67 of 86 training reports. The NOAA NCEI CSV address returned an HTML page. The NOAA Global Hourly public mirror had the original SYNOP remarks, so we used that file and reserved the NCEI compressed fixed-width stream for a second calculation. Both are renditions of the same station reports. Report amounts, timing and all historical forecasts are retrospective. The timestamp is explicit but does not establish actual original receipt time. Code 3 in AA1 is a concern about accumulation, whereas iR = 3 in a raw SYNOP report is a zero-precipitation indicator. These are distinct fields.

## Real availability check

3de6f6c added a public single-use airport receipt completely separate from the owner forecast service. At 18:28 IST on 29 December the 12 UTC forecast needed for the 31 December morning report was unavailable. A direct status check returned HTTP 400 for the 29 December run and the older 28 December run was available. No receipt was written. Synthetic checks of later settlement are software tests exclusively. Do not backdate unavailable forecasts. Do not score or edit the separate V5.5 private receipt.

## Historical decision

7387a99 froze all source identities and the different implementation of the calculation. Both blocks failed. Every report crossing 25 mm bears AA1 condition 3. The 32 rows surviving the strict filter contain no such cases. The nested model lost less probability accuracy than the three-feature model in both windows, but missed one of three high reports. The three-feature model missed none of those three. Preserve both negative and positive observations. No model selected, no adjustment to cutoffs. Retire the two windows. The independent Python calculation matched eligibility, predictions, contingency tables, Brier scores and resampled bounds. A separate Node check validates all offline rows and refused a modified probability in an isolated copy.

## Field and trial design before implementation

Require non-personal marker, benchmark and record codes. Compare a direct road depth with the possible depth from the difference of two elevations, allowing the same stated instrument error per reading. A positive lower bound on both supports wet at that point. A single zero cannot establish a dry day. Require zero measured depth, mutually consistent readings and operator attestation of complete, dry day coverage after the end of that IST date. A dry report is still an attestation. No unverified safety conclusion. Reject a dry attestation combined with wet evidence. Pair only a drawn route to an outlet with independently checked placement, same verified datum, a separate record reference, outlet measurement and obstruction percentage. Use an inclusive 15-minute absolute separation for quality control, allowing midnight rollover. This pragmatic collection limit has no calibrated hydraulic significance. Retain a valid street-only finding if the outlet is incomplete. Clear stale results on edit. Discard data on leaving the panel.

Run a separate pilot with six exact-answer questions per condition, one point per correct response, unknowns and errors separate. Include agreement, self-declared role, worksheet and assisted order, elapsed times, incomplete rounds and explicit unsafe interpretations. Compare only completed pairs. Fixed legacy simulation for both. No instrumented efficacy claim or change to the older protocol. Do not combine practice results with human evidence.

## Reproduction

Node 24 for the app. Python 3.12.16 for the public data calculation, NumPy 2.3.5 only for the independent cross-check. For external replay, start at the project root in a scratch checkout. Files are create-only. A prior complete download can be supplied in place of the fresh external raw directory. Use authorized access within upstream limits. This calculation is optional for the offline exercise.

~~~sh
set -eu
work=$(mktemp -d)
raw="$work/raw"
python3 -B -m scripts.clock57 train "$raw" "$work/fit.json" --fetch
cmp "$work/fit.json" data/flow/fit57.json
python3 -B -m scripts.clock57 score "$raw" "$work/scored.json" --fetch
cmp "$work/scored.json" data/flow/clock57.json
curl --fail --silent --show-error https://www.ncei.noaa.gov/pub/data/noaa/2024/432790-99999-2024.gz -o "$work/second.gz"
python3 -B -m scripts.reference57 "$raw" "$work/second.gz"
npm run verify:data
~~~

Omit both --fetch flags if using the pinned cache. NOAA CSV bytes are hashed as received. For the forecasts, discard only server generation time and hash canonical sorted, compact JSON. The normalized request identities are in scripts/sources57.json. A changed historical response must fail identity checks. Never replace an earlier fit or treat a replay as a new test set. Open-Meteo Single Runs was requested with the ECMWF model parameter. The payload validates grid, UTC, units and time sequence but has no cryptographic attestation of model or issue time.

Separate optional receipt commands are `python3 -B -m scripts.checkpoint57 issue EXTERNAL_DIRECTORY` followed after the closed IST day by `python3 -B -m scripts.checkpoint57 check EXTERNAL_DIRECTORY`. A successful issue would contain a local receipt time, input identities and model hash. The clock and file are locally controlled. A local single-write guard cannot independently certify that the record was made at that time. No background job has been added. A new public run must arrive before the start, and a changed forecast payload or disputed, duplicate, missing or late report stays unscored. NOAA's annual archive can lag or be unavailable. Do not retry by changing the date, writing a replacement or substituting an estimate.

## Review findings

The initial type check rejected an overconfident missing-date dictionary. Switched to an optional value per date. The first five browser checks then passed. During manual code and screenshot review I found that an edit cleared a result while its prior confirmation could survive. An outlet edit now resets the connection confirmation. A street measurement or reference edit also resets the street and dry-day attestations. Browser checks cover both. The short pilot now explicitly separates a missed shortage and unsupported blanket closure from an unanswered item. A new test first failed on those missing fields, then all 14 focused tests and five browser workflows passed. No historical model, default map or shelter calculation changed. See the private build-ui, ui1, red-review and ui2 logs.
