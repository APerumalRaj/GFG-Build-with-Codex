# Model and data registry
The release remains experimental. These are runtime statistical and physical models, separate from development-model selection.

| Version / target | Data and partition | Inputs / baseline | Result / decision |
|---|---|---|---|
| velachery-flow-1, physical inspection ranking | GCC NEM 2020 six reported sites, 379 of 1,898 land cells, locked in 812568b before scoring | 45 x 44 terrain, mapped wet cells, population proxy, rain and assumed losses/drains; low elevation | Both 2/6 exact, adjacent-cell halo 5 vs 6 with broader area; do not tune on this inventory |
| rain logistic v1 | Anna University gauge, Jan–Jun 2024 + Jan–Feb 2025 complete pairs; Mar–Apr 2025 development 61 days | Previous-day GFS/ECMWF log totals, maxima, disagreement; constant training frequency | Brier .028 vs .03196, 1/2 hits, one extra; refit on expanded train, no promotion |
| rain logistic v2 | Fit 267, May–Jun 2025 40 usable testing days | Same five features; constant freq | Brier .07147 vs .04753, 0/2 hits, 3 extra; 21 missing days; rejected for operational use |
| level ridge v1 | Veerangal Odai, Sept–Oct 2025 train 270; November 30 windows | Recent lagged readings; last reading | MAE .016743 vs .015333 in instrument units |
| level correction v2 | 300 train, December 31 windows | Recent changes, half-weight regularized correction; persistence | MAE .012595 vs .012581; rejected |
| level causal median | 330 initial windows; Jan–Feb 2026 fresh 58 windows | Last 21 matured changes matching trend, require seven, cap .05; persistence | MAE .006552 tie, all 9 changes missed; no promotion |
| daily checkpoint log | Future manual attested checkpoint outcomes, no confirmed records as of baseline | Assumed logistic starting weights, hourly simulated excess, rain and disagreement; fixed start weights | Uncalibrated shadow model. Earlier frozen predictions immutable. Missing/dry distinct, late-weather proxy excluded. V4.1 accepts append-only amendments, effective as of issue time; no model parameter or historical split changed. |

Hash/URL lineage: data/flow/inputs.json, data/flow/SOURCES.md, data/south/POPULATION.md and data/SOURCES.md. Publication status for archived observations is limited to derived values. Do not assume rights for raw data. Evaluation details and reproducibility: docs/FLOW-PROTOCOL.md and FLOW-RESULTS.md. Historical splits retired. No sufficient field sample to define a credible promotion threshold; define a prospective protocol with representative independent storms and a miss-rate constraint before collecting or opening a future holdout. Avoid random splits of correlated time/space records.

## V5 physical scenario family · CR-07

The V5 as-drawn graph is the default exercise. The optional 67 additional inferred links are a sensitivity test. Both use 60 s drain steps, finite storage and a 20 mm/h cell inlet assumption. No parameter was fitted to flood labels. Single-channel uniform-flow agreement, whole-grid conservation and step-size checks are documented in V5-RESULTS.md. These cover numerics only. No change to the dated velachery-flow-1 issue, scoring or learning rule. No operational promotion. The forecast book retains its original v1 identifier alongside its V4.1 implementation.
