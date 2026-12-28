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
