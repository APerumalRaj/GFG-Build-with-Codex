# Residential population layer

**Credit.** Adapted from GHS-POP R2023A © European Union. Schiavina, M., Freire, S., Carioli, A. and MacManus, K. (2023). *GHS population grid multitemporal (1975–2030)*. European Commission, Joint Research Centre. [DOI](https://doi.org/10.2905/2FF68A52-5B5B-4A22-8F40-C41DA8332CFE). Accessed on 27 December 2026 from the [AWS Registry of Open Data](https://registry.opendata.aws/ghs-pop/) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Retain attribution, source, licence and a description of modifications when sharing. No endorsement is implied.

**Scope.** The 2015 and 2020 grids estimate residents. The 2025 grid is a residential population projection. Census and administrative totals are distributed across pixels using modelled built-up patterns. These values are neither an official ward census nor live headcounts. They cannot identify occupied buildings, commuters, vulnerable individuals, relocation needs, or shelter attendance. A zero does not prove an area empty.

**Preparation.** The input rasters contain estimated people per 3 arcsecond pixel (about 90 m) in WGS84. The three GeoTIFFs are [2015](https://jrc-ghsl.s3.eu-central-1.amazonaws.com/ghs-pop/r2023a/4326/3asec/2015/GHS_POP_E2015_GLOBE_R2023A_4326_3ss_V1_0.tif), [2020](https://jrc-ghsl.s3.eu-central-1.amazonaws.com/ghs-pop/r2023a/4326/3asec/2020/GHS_POP_E2020_GLOBE_R2023A_4326_3ss_V1_0.tif) and [2025](https://jrc-ghsl.s3.eu-central-1.amazonaws.com/ghs-pop/r2023a/4326/3asec/2025/GHS_POP_E2025_GLOBE_R2023A_4326_3ss_V1_0.tif). The script fetches only the intersecting compressed block of each raster. Pinned source hashes guard against changes. Run `python prepare_population.py pop.json` with NumPy and network access.

The output clips to 80.208–80.244° E, 12.882–12.916° N. Each source pixel contributes its population in proportion to its longitude and latitude overlap with each of 64 × 62 target cells. The script verifies that target totals match the independently clipped rectangle within 0.00001 person before rounding. Counts are stored to four decimal places to conserve sums. This conversion cannot improve the geographic precision of the source. Values use row-major order starting at the northwest corner.

| Reference | Rounded residents in this rectangle |
| --- | ---: |
| 2015 estimate | 55,084 |
| 2020 estimate | 61,033 |
| 2025 projection | 64,238 |

Use one year per scenario. Sum fractional counts across a selected area before rounding. Report exposure as approximate residents within screened cells. Apply separately declared assumptions to model transport or shelter demand. Do not compare population values with recorded flood extent as though they were water observations.
