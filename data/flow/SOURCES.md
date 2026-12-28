# Velachery V4 · source notes and limits

28 December 2026. Geographic layers have the same footprint as the earlier pilot. All underlying V2 source credits and the GHS-POP citation in data/south/POPULATION.md apply here too.

- Roads, waterways, vegetation and building geometry from © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) under ODbL, using the existing map and attribution in data/SOURCES.md. Terrain via the existing Mapzen / SRTM grid. The physical layer uses mapped centre-point water membership and a capped proxy for hard surfaces using building area and assumed 10, 8, 5 and 4 m road widths. No direct pavement material, refuse collection, traffic or property damage observations are supplied.
- Adapted GCC SWD sheets extracted by @reclaimchennai, [as-drawn conduits and nodes](https://github.com/reclaimchennai/chennai-swd/tree/24d32e720368494b50b6fa617e5903a4d4a1aa46/as_drawn/geojson), [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Clipped to intersecting geometries, projected to local metres, restricted by direction, flags, dimensions and slope, and aggregated by grid. Local identifiers, geometry and derived flow capacity retained. Capacity is an assumption. A documented drain does not guarantee an open path. No endorsement implied.
- GHS-POP R2023A 2025 projection © European Union. Schiavina, Freire, Carioli and MacManus (2023), [DOI](https://doi.org/10.2905/2FF68A52-5B5B-4A22-8F40-C41DA8332CFE). Adapted under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Same underlying tile and area weighting as the district pilot, different grid. Resident counts are modelled.
- [Open-Meteo](https://open-meteo.com/en/docs/previous-runs-api) weather data, CC BY 4.0. GFS Global and ECMWF IFS 0.25°. Historical previous-day precipitation aggregated to local days, peaks and disagreement, transformed for statistical training. The current paired request uses the next 48 hourly labels and the preceding 48 hours, which can include the remaining forecast hours of today. The best-match past input is a model estimate. Source providers include NOAA and ECMWF.
- Chennai DSS via UngalSoththu / CashlessConsumer [station transactions](https://huggingface.co/datasets/CashlessConsumer/chennai-flood-monitor-transactions) and [GCC NEM 2020 hotspots](https://huggingface.co/datasets/CashlessConsumer/chennai-flood-history/tree/60074d53fc80d5b61e07494d4c52cebafe242198). Derived coefficients, aggregate losses and relative channel changes only. No supplied label establishes street passability. Check upstream redistribution terms before external release.

## V5 drainage geometry

GCC SWD sheets, extracted by @reclaimchennai. [Project and limitations](https://github.com/reclaimchennai/chennai-swd/tree/24d32e720368494b50b6fa617e5903a4d4a1aa46) · [derived data CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) · road routing © [OpenStreetMap contributors, ODbL](https://www.openstreetmap.org/copyright). Original sheets belong to GCC. Adaptations include a filtered reach-length lookup and a separately labelled hypothetical geometry subset in data/flow/network.json. No endorsement or as-built status implied.

The original as-drawn files above supply lengths, node coordinates and outlet identities. The optional [connection source](https://github.com/reclaimchennai/chennai-swd/blob/24d32e720368494b50b6fa617e5903a4d4a1aa46/web/data/network.json) supplies additional geometry, dimensions, invert direction and slope. Ignore its outcome labels and all promoted outlet flags. A road following a likely alignment is weak evidence for an underground link. Straight connections are assumptions. The script checks three exact SHA-256 values before extracting. Retain the source folder structure or pass directories separately.

```sh
python scripts/prepare-network.py /path/to/as_drawn/geojson /path/to/web/data /tmp/network-check.json
cmp /tmp/network-check.json data/flow/network.json
npm run verify:data
```

Accept only positive finite geometry and invert-directed flow. Extension endpoints must have original UIDs within this pilot, stay inside it and match original locations within 1 m. Exclude duplicate or reversed pairs. Before the outlet conflict check there are 50 road alignments, 5 straight assumptions, 11 junctions and 2 other cross-ward links. Exclude outgoing links W179_C1→W179_C3 and W178_F3→W178_F2 because their origins are marked as outlets. More detail in docs/V5-PROTOCOL.md.
