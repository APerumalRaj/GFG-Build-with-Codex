# Sholinganallur · review and validation

**27 December 2026 · Prototype 0.3. Fictional exercise only. Do not use for emergency navigation.**

## Decision

Use for rehearsing a response with uncertain data. It answers conditional questions about the number of places, journeys and meals that a given set of assumptions implies. The field team needs its own evidence before taking action. The flood screen misses many reference locations and flags large areas outside them. Do not infer depth, structural safety, a confirmed evacuation count or individual safe routes. No test in this release establishes lives saved or validates an order to close schools.

## What a reviewer can do

- Start with 180 mm spread evenly over 12 hours after an assumed 35 mm in 48 hours. At hour 12 the model places 29,977 projected residents in high or critical cells. It touches 557 mapped building features including 57 with a residential tag. Unmapped buildings, building heights and who is inside remain unknown.
- Under the default fractions, 5,997 potential transfers include 1,799 needing assistance. Of 3,899 requests for shelter, 1,600 are assigned and 2,299 are unmatched. OMR north has the largest shortfall at 988. That is a reason to confirm local headcounts and access. A planner can overwrite the transfer number, inspect other areas that lose places and test candidate hubs. The optimisation favours short journeys and can leave peripheral areas behind.
- The fleet estimate is 70 loads or six waves across 12 vehicles, each with 24 seats. The 90-minute assumed cycle implies 540 minutes. It omits independent departures, inaccessible pickups, staging time and drivers' shifts. Relief for 7,915 people over two days yields 47,490 meal portions and 47,490 litres of drinking water under trial assumptions. These are exercise quantities, not public health or supply standards.
- Compare travel at the same hour. Counts below are simulated. Avoiding commuting can reduce competition for the roads while leaving the shelter shortage unchanged.

| Scenario | Commute vehicles/h | Person trips/h | Overloaded segments | Shelter gap |
|---|---:|---:|---:|---:|
| Regular | 2,052 | 2,504 | 55 | 2,299 |
| School holiday | 1,647 | 1,694 | 35 | 2,299 |
| Remote work | 1,013 | 1,465 | 6 | 2,299 |
| Both | 608 | 655 | 3 | 2,299 |

## What happened on new historical cases

[Protocol](P3-PROTOCOL.md) and [aggregate results](../data/south/results.json). First protocol at f6f2ac2. We prepared the map and the first comparison at cd5481c, revised terrain after the 2005 round, then increased wetness persistence and compressed extreme loads after a miss on the 2017 streets. Freeze d35b77f preceded both final map scores. The tests cover different events in one geographic area. Some label metadata and map coverage were inspected for feasibility before scoring. These are retrospective comparisons with coarse labels, not a blinded trial or an evaluation of another city.

| Reference and role | Matched / mapped | Missed | Extra | Land flagged | Recall | Precision against map | IoU |
|---|---:|---:|---:|---:|---:|---:|---:|
| 2005 IRS · adapted 0.2 | 67 / 990 | 923 | 123 | 5.4% | 6.8% | 35.3% | 6.0% |
| 2005 IRS · first candidate | 592 / 990 | 398 | 1,232 | 52.1% | 59.8% | 32.5% | 26.6% |
| 2015 NRSC · frozen candidate | 167 / 1,043 | 876 | 883 | 30.0% | 16.0% | 15.9% | 8.7% |
| 2024 Sentinel-1 · frozen candidate | 74 / 107 | 33 | 1,843 | 54.8% | 69.2% | 3.9% | 3.8% |

The adapted 0.2 baseline flagged zero high cells in both final map checks. Its recall and IoU were zero and precision undefined. The first 2005 candidate differs from the frozen model. No post-change scoring on a retired event. A separate top-700-cell comparison against the flood maps gave recall of 22.9% versus the baseline's 21.4% in development. For 2015 the frozen model got 7.4% versus 23.9%. For 2024 it got 17.8% with no meaningful baseline ordering. Even uniform selection would capture about 20% on average. This failed the concentration objective. More model tuning needs unused events, fresh observations and better inputs.

One cell represents roughly 61 × 61 m. Of 3,968 centres, 468 are masked by mapped standing water or wetland. Comparisons use the remaining 3,500. IRS and NRSC use centre intersection, with NRSC pixel code 1. The 2024 test requires at least ten positive source pixel centres per cell. Unknown areas are especially extensive in this positive-only raster. Recall divides hits by reference positives. Precision divides hits by flags and IoU divides hits by the union. Here an extra flag means a location outside the reference. It is not evidence the location was dry.

We evaluated the peak after 48 hours of warm-up with ERA5 rain over October–November 2005, 1–7 December 2015 and 1–15 December 2024. Satellite delineations lack exact matching hour labels. These tests isolate a screening proxy with reconstructed rainfall. They do not test forecast-to-flood performance end to end. The app's two-day presets intentionally differ from multi-day comparisons.

**Street evidence.** Revision two found 0 of 2 unique positive street midpoints near 07:00 IST on 4 November 2017. The frozen model found 0 of 3 unverified points dated 14 November 2025 with the 09:00 label. One point was masked. Neither had neighbouring hits. Smaller samples of reported locations cannot estimate a false-alarm rate. A later independent welfare checklist spends a fixed 700-cell budget. Local year-tagged municipal street points gave 0/2 exact and 1/2 within a cell in 2021, then 1/1 exact in 2023. The wider footprint covers 1,426 and 1,429 land cells respectively. The rain screen alone also scored 0/2 and 1/1 on these tiny samples. No improvement can be claimed. Repeated points collapse per cell. Year-only labels do not confirm the exact event date.

## Rainfall checked separately

Station CHNZ15SRG11 from the [public DSS mirror](https://huggingface.co/datasets/CashlessConsumer/chennai-flood-monitor-transactions). Each model value is a day-minus-one hourly forecast from [Open-Meteo previous runs](https://open-meteo.com/en/docs/previous-runs-api). Model grids are spatially coarse and can have different centres. Gauge cutoff time is uncertain. Dates below use IST. The exploratory thresholds have no warning status.

| Season | Usable / planned | GFS or wetter-model MAE | Paired MAE | Paired bias | Hits / observed | Extra |
|---|---:|---:|---:|---:|---:|---:|
| Oct–Dec 2024 · three days · GFS | 30 / 30 | 25.85 | 24.08 | −13.66 | 1 / 3 | 0 |
| Oct–Dec 2025 · three days · GFS | 30 / 30 | 21.58 | 20.04 | −9.72 | 0 / 2 | 0 |
| Jul–Sep 2024 · daily · wetter | 90 / 90 | 7.00 | 5.73 | −0.20 | 0 / 6 | 0 |
| Jul–Sep 2025 · daily · wetter | 77 / 90 | 9.53 | 7.11 | −0.20 | 0 / 4 | 1 |

MAE is mean absolute error in millimetres. Bias is forecast minus observed. First we assessed the 2024 season in non-overlapping three-day blocks from 1 October to 29 December using hourly labels 01 through the following 00. The paired mean was fixed before scoring 2025. The threshold was 100 mm per block. A zero forecast scored 29.38 mm MAE on the 2025 test. The paired mean still missed both large totals and its worst error was 151.1 mm.

After these misses, a separate protocol at 696618a used 1 July through 28 September, labels 00–23 as displayed by the app, and a 25 mm daily threshold. Choosing the wetter model each day also missed all qualifying days in both samples and added five flags in 2025. We retained the paired mean with explicit model choice and intensity stress tests. Thirteen days had incomplete comparisons in 2025 and were excluded. Moving totals to the 08:00 ending label changed 2025 paired MAE to 22.70 mm per three-day block and 6.88 mm per day respectively. Those alternative alignments still missed every qualifying event. The verification uses rolling previous-run outputs, not a single fixed-issue 72-hour forecast. These scores cannot establish lead time.

## Model and data limitations

- The [screen](../src/district/hazard.ts) combines two decaying rain stores with relative elevation and distance to water. The drainage slider is dimensionless. Index thresholds 30, 55 and 95 indicate watch, high and critical. They do not measure water depth. The first and last hourly flags refer to modelled residents somewhere in the box. A last flag at H+48 leaves the duration open. The timeline allows gaps. Reports override the mask and persist for the entire exercise. The [checklist](../src/district/priority.ts) ranks cells using 40% log population, 30% street presence, 20% local depression and 10% rain.
- Each cell belongs to the nearest of eight illustrative anchors. Area density includes all assigned cell area. GHS-POP 2025 projection is held constant for all rain years. A footprint is counted once if any touched cell flags. It is assigned to its first intersecting cell's area. OSM coverage is incomplete. Site A uses a street node near an [OSM school point](https://www.openstreetmap.org/node/11253282590). The [GCC register](https://chennaicorporation.gov.in/gcc/pdf/Relief_Center_details.pdf#page=18) row 212 lists 3,000 at the government school on Rajiv Gandhi Salai. A [secondary extraction](https://github.com/reclaimchennai/chennai-monsoon-map) of the 2026 plan reports 300 and an uncertain pin. The exercise uses 300 at A with three artificial hubs. None has verified occupancy, accessibility, a usable entrance or approval. No public alert is issued.
- Transfers default to 20% of exposed residents, rounded in each area. Overrides replace counts across all hours. Shelter and assistance use 65% and 30% of transfers and may overlap. Add 8% of other exposed residents for relief. Supply days, litres, meals, percentages and vehicle assumptions are editable. No distribution outside the study box is modelled.
- Dijkstra uses 30, 21, 15 or 10 km/h and nominal segment capacities of 1,150, 700, 360 or 170 vehicles per hour. Critical cells, closures, manual reports and optionally high cells block roads. Closed, water-masked and excluded sites offer zero places. Watch and high cells multiply time by 1.18 and 1.8 and capacity by 0.85 and 0.60. A delay doubles time and multiplies capacity by 0.60. Valid paths use mapped directions. Boundary truncation, missing streets, turn restrictions and flooded underpasses limit reliability.
- Allocate as many people as possible under capacity and trip time, then minimise total person-seconds. Area-level rounding can slightly shift commute totals. The school scenario retains 10% of assumed school vehicles and remote work retains 35% of work vehicles. Commute destinations are proxies. One loading pass adds commute journeys and initial assigned shelter vehicles to road segments. Delay multiplies time by 1 + min(4, 0.15 × (flow / capacity)^4). Re-route and reallocate once. Ratios describe that first loading pass, not a traffic equilibrium. No background through traffic, queues or return trips are simulated. The +50 option holds final route costs fixed until applied.

## Audit and reuse

For attribution and inputs see [south data](../data/south/SOURCES.md), [URLs and hashes](../data/south/inputs.json) and [population](../data/south/POPULATION.md). Dynamic API responses may change. The browser uses bundled, preprocessed data. Python research scripts are optional. They require Python 3 with NumPy, SciPy, Shapely 2, PyArrow and pandas according to the imports.

1. scripts/south.py reads the named local inputs and writes the map, terrain and rain data. scripts/prepare_population.py creates the projection layer. No raw observations are required to run the app.
2. scripts/events.ts saves an exclusive prediction file. scripts/compare.py reads it and reference inputs. Indicators use only the rain and physical layers. For a **new** event, extend the date registry, freeze the code and prediction, then open the new reference. Keep results outside the repository until reviewed. Do not relabel a previously explored event as held out.
3. Reference data came from [Chennai Flood Monitoring DSS via UngalSoththu](https://huggingface.co/datasets/CashlessConsumer/chennai-flood-history/tree/60074d53fc80d5b61e07494d4c52cebafe242198), [OSM India 2017](https://github.com/osm-in/flood-map/blob/gh-pages/data/chennai-flooded-streets-23-Nov-2017.geojson), [DearRk's 2024 Sentinel-1 interpretation](https://www.arcgis.com/home/item.html?id=7176558bd7cc4e5a947a770fba0fb6a3) and [Reclaim Chennai's year-tagged points](https://github.com/reclaimchennai/chennai-monsoon-map/blob/56c3a6a20f93b8f301cfab474cdbafb94a525ef4/data/layers/flood_spots.geojson). Credit @reclaimchennai, from GCC and TNGIS data. Rights for distribution of reference geometries were not established, so this release includes aggregates only.
4. scripts/welfare.ts reads the street-level subset of the municipal points. scripts/raincheck.py and scripts/daycheck.py provide the separate rain evaluations. No retired evaluation runs in the normal test suite. The two earlier prototypes remain available with their own software regression checks.
5. Next decision gate for an operational pilot would require field-verified, time-stamped flood and dry observations, local rainfall and drain telemetry, level and tide information, validated routing, centre readiness and review by municipal specialists. A new independent period must be reserved before further tuning.
