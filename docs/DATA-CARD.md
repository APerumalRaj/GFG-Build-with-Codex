# CrisisRoute data and decision card
28 December 2026, Velachery pilot. Read with data/flow/SOURCES.md, data/south/POPULATION.md and the source hash manifests. **Fictional exercise only. Do not use for emergency navigation.**

| Quantity | Actual representation | Limitation and use |
|---|---|---|
| Terrain | OSM-aligned 45 × 44 grid, approximately 2.71 × 2.66 km, SRTM derivative | Grid elevation, not microtopography or building floor level |
| Roads/buildings | Attributed OSM snapshot, mapped segments and footprints | No measured passability, pavement drainage, actual occupancy or damage |
| Storm drainage | 316 surveyed reaches, 189 direction/completeness-qualified, 155 cross model cells, 11 marked outlets | Only nine traced to recorded outlet in prior directed audit. Full topology, invert, surcharge, blockage and tide unknown. Assumed background drain loss |
| Population | GHS-POP R2023A 2025 residential projection, approximately 189,931 in pilot | Projected people per grid, not a census at flood time. Travel/occupancy multipliers are hypothetical |
| Rain | Open-Meteo paired GFS/ECMWF hourly mm, 48 preceding and 48 target labels, first target day frozen | Spatially coarse, different model grids; preceding hours can include forecasts, source receipt timestamp is not model run time |
| Gauges | Chennai DSS via public archive; Anna University rain and Veerangal Odai level, restricted time coverage | Original local day accumulation boundary uncertain; missing day excluded; channel readings in instrument units, not street depth |
| Historical flood points | GCC NEM 2020 inventory six in pilot | Positive-only, no negatives or time-matched rain; cannot compute full prediction accuracy |
| Field observations | Owner-attested wet/dry checkpoints or local-day gauge data | Requires private source ID and class in V4.1. Underlying evidence not stored or independently authenticated. Unknown remains unknown |
| Logistics / mobility | Fictional centres, capacity, demand/provided transport, timing and meal/water policies | Manual what-if model; no live occupancy, traffic, shelter staffing or resource confirmations |

Input versions and attribution in data/flow/inputs.json and data/flow/SOURCES.md; packaged JSON SHA-256 inventory data/release-inputs.sha256.json. Dates and retrieval gaps remain as documented there; a hash proves identity, not sensor authenticity or license. Raw labels and private record references never enter Git. No personal or precise vulnerable-household records requested. Prior historical datasets are consumed test sets for current model selection.

## Feature decision
Rainfall timing, storage, soil, slope, directed drain capacity and local blockage have causal relevance to the physical exercise. Their observational availability varies. Land use and travel proxies are used only in scenario assumptions. Separate fitted features in MODEL-REGISTRY.md use before-outcome data. A verified drainage-network hydraulic model, tailwater, field levels/extent and actual site availability are higher value than additional user sliders. No new fit or ad hoc ablation uses the consumed test dates. One-variable UI sensitivity is a scenario contrast, not statistical feature ablation.

Corrections retain the original attestation and subsequent private references. Evaluation uses the latest effective result and counts withdrawals as unknown. Training uses only effective results available before each new issue. Archive timestamped exports for reproducible as-of scoring. References are attestations, not authenticated field data.

## V5 amendments

data/flow/network.json contains 189 length joins for the original eligible reaches and 68 connection candidates with provenance. Two outlet-source conflicts are filtered at graph compilation, one from each set. The final graphs have 188 and 255 active links. SHA-256 and geometry checks in scripts/prepare-network.py apply to the pinned sources. The derivative is included in the 17-file JSON integrity manifest. See data/flow/SOURCES.md. No new outcome data or identities are ingested.

## CR-08 · Offline experimental inputs

Two 2026 six-hour calendars each have 1,388 potential slots. Chennai uses 552 initial and 219 feedback windows and scores 221 then 231. Kochi uses 490 initial and 188 feedback and scores 186 then 199. Six Kochi windows were discarded on invalid precipitation. There are 118 and 275 unknown report labels respectively among accepted forecasts. Additional usable windows fall into the date buffers and case exclusions. A negative means a complete half-hourly message series without a current rain code. No claim about all intervening minutes follows. Airport stations differ from the pilot streets. Complete-case filtering can bias results when bad weather causes missing reports.

Water data are aggregate training and evaluation summaries from 325 training and 258 test station-days, four subways. A valid pair needs unique finite readings at all three scheduled local times. Data do not establish instrument reference, usable capacity or safe access. See V51-RESULTS.md, V51-PROTOCOL.md, V51-REVIEW-PLAN.md and data/flow/SOURCES.md for exact horizons, exclusions and provenance. Source reports are contextual evidence. Later outcomes remain outside all model inputs.

## CR-09 · Distinct evidence sources

Station dates, airport weather windows and GCC street locations have different units, time spans and observation mechanisms. See [sources](../data/flow/SOURCES.md) and [review](V52-RESULTS.md). Four pairs of identical station-year sequences were excluded. Missing forecast pairs or incomplete METAR coverage are excluded. Report locations retain cell IDs only. Unreported cells have unknown outcomes. Weather estimates never become verified street labels. No private owner book is embedded. Raw inputs and licences need separate review before publication.

## V5.3 · Instrument study and optional street evidence

Chennai DSS records via UngalSoththu / CashlessConsumer and Open-Meteo fixed-lead precipitation estimates. See data/flow/SOURCES.md, scripts/sources53.json and docs/V53-PROTOCOL.md. Six public level stations, four rain gauges and one shared regional pair of weather series. No timed street labels. Unknown elevation datum, reporting cutoffs, sensor health, aggregation boundaries and catchment membership. 127 of 618 site-days unpaired. Duplicate and invalid values excluded. 33 pairs on qualifying local gauge dates, 31 under the earlier label. Never pool instruments as if comparable or count simultaneous readings as independent storms.

The optional report sheet belongs to its local owner. No upload, persistence or use as a training input. Presence of an evidence ID and confirmation cannot authenticate a report. No personal names, exact home locations, health records or sensor credentials are needed. Public reuse of source datasets and derivatives still requires review.

## V5.4 · Same-site chronological test

scripts/sources54.json pins the Chennai DSS level table, public level registry and six Open-Meteo fixed-lead weather responses. Metadata and clock coverage were inspected before the score. February through August 2026 cover the new six-site study. The earlier learned comparator is frozen at the CR-10 weights. Hour-ending predictions are retrospective inputs. The six query coordinates yield one regional pair of series. No independent local rain totals for the test dates. See data/flow/SOURCES.md for credits and usage limits.

419 of 528 test pairs eligible. All methods share the same cases. 19 pairs have a zero at an endpoint. A zero is retained as an instrument value and tested separately. The archival sign, vertical reference and sensor maintenance status remain unknown. No household or road observations are included. Only aggregate outputs are packaged. Repetition of a case is never evidence of a new storm.

## CR-12 · V5.5 research inputs

Version 5 of Chennai Water Management, 118 dated CMWSSB reports for checks and experiments, and a two-model regional weather series. See data/flow/SOURCES.md, scripts/sources55.json, scripts/november55.json and scripts/forecast55.json. Separately inspected six board reports for archive reversals. Normalized rows keep the four source sites aligned. Empty storage or zero values cannot establish a dry reservoir. Missing flow is unknown. Station rainfall is observed archive context with incomplete reporting semantics. Weather guidance is an estimate.

Storage changes use MCFT. Height changes are in feet at the reservoir. Local street elevations use centimetres above a common verified survey reference. No reference connects these reservoirs to a measured road. No street-depth data or proven drainage paths were added. The form is an arithmetic comparison of user-supplied readings. All eight retrospective windows are retired. Keep the next-report receipt and unredistributed source records outside the portable package.

## CR-13 · Local evidence

The 28 external input identities in scripts/sources56.json cover 19 forecast responses, two DSS station tables and seven municipal CSVs. The October 2025–February 2026 study uses 8 daily station series, with 624 matched primary cases and 384 stress cases. Gauge clock, original bulletin availability, archived zero quality and time of observation delivery remain uncertain. The 25 mm and 65 mm cutoffs are research definitions. Storms span multiple stations and dates. Both clocks use the same recorded outcomes.

The two full storm drain GeoJSON sources are pinned separately in scripts/outlets56.py. Elevation summaries at 299 endpoints and three outlet paths are drawing-derived. The complete network cannot be inferred from these data. A reach with an unknown downstream path is never rated as zero discharge. Zero street depth at one time is insufficient for a dry-day outcome. See data/flow/SOURCES.md for attribution and publication constraints. No genuine private label, street sheet or original gauge table is bundled.

## 29 December 2026 · Airport report classes

See V57-PROTOCOL and data/flow/SOURCES.md. The 2024 morning report, prior report and two 24-hour forecasts must coincide on the prescribed station and interval. Only 99 of 112 test dates matched. Omitted reports are explicitly listed. The forecast grid point differs from the station and the station differs from Velachery. Of 99 targets, 38 carry the raw zero indicator, 11 are traces and 50 have condition 3. All 15 qualifying reports carry that condition. Positive examples disappear if condition 3 is excluded from either station date. No exact number of submerged streets, households or people can be inferred. The two test windows remain retired. Derived offline values and hashes only, no original files or private records.

## V5.8 · Tharamani and Meenambakkam

See data/flow/SOURCES.md and scripts/sources58.json. Study dates are in 2025. The primary target is the state gauge's reported amount under a provisional daily 08:30 IST interpretation. One timestamp per date supports but cannot certify that interval. There are 245 usable study-range rows per site and 245 matching single-run forecasts, with 196 scored at the primary site. Both sites have a longest zero streak of 14 days and no missing dates in that range. Zero means a recorded zero with no independent assurance against source infilling. No negative street label follows. Archive delivery and revision times are unknown. NOAA 43279 is a secondary same-date check only. Forecasts are grid values, not street measurements.

The diagram covers 188 eligible drawn segments after prior filters. The 67 optional links are unverified. No new hydraulic capacity or observed damage data are inferred. Original measurements, trial records and receipt files are excluded. The distributed research tables contain aggregate quantities only for the V5.8 comparison. See the separate use restriction in SOURCES.md.
