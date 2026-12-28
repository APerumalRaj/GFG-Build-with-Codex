# CR-09 · Review after the first locked check

dd1fcec preceded local street matching and the first score for both rainfall periods. Retire A and B. Each had a daily Brier reduction below one thousandth against seasonal frequency, with intervals spanning zero. Five-station flags found 12 of 72 qualifying days in A, then six of 42 in B. False alarms numbered 54 and 30. The fixed model detected only five of the 24 days at or above 65 mm. It cannot justify changing operational decisions. The seasonal reference's chosen threshold never fired. The lagged model gives a weak weather-history benchmark. Avoid making it look like a new weather service.

Three eligible municipal cells were available. No list had an exact hit. The default 379-cell screen reaches two of three with a one-cell margin, but covers 1,419 land cells with that margin. Show extent alongside hits, include map misses and avoid treating unreported cells as non-flooded. No additional fitting to these points.

Candidate follow-up for accuracy is to examine current-weather inputs with a better seasonal training distribution. Distinguish an airport rain-code classification task from the older 25 mm archive and from checkpoint flooding. Chronology matters more than obtaining a favourable score.

## Before examining the separate VOMM outcomes

The lagged gauge experiment lacks actual forecast inputs. Retrieved the IEM airport archive for 2024–25 (35,050 rows, checked header, archive hash and size only). A second question follows directly from the V5.1 rare-positive failure. Compare full-season training and two archived model forecasts against simple reference methods for the same six-hour Chennai airport current rain-code target on a different calendar. The forecast covariates and years overlap earlier gauge studies. These VOMM labels have not been used. This is a retrospective diagnostic on new target records, not an independent set of flood events, nor a rerun of V5.1 in 2026.

Use the existing CR-08 present weather parser and V4 Open-Meteo GFS/ECMWF files (previous_day1). Keep only complete windows of twelve half-hour reports and paired nonnegative finite hourly amounts. Missing dates stay missing. Start on Jan 2, 2024. Initial fit through 29 Dec 2024. Check January through May 29, 2025 for development only, with two-day gaps. No feedback from test months. Freeze models, fixed 0.50 and 0.20 cutoffs, coefficients, training and development counts before testing. Score June–September 2025, then October–30 December 2025 separately.

Compare the initial constant frequency, monthly frequency, the original V5.1 eight forecast groups, a logistic using seasonal and clock terms only, and the same plus log1p of the two model totals, log1p single largest predicted hour and a both-wet indicator (both totals at least 0.1 mm). Use the same standardised C=1 training code with annual and semiannual harmonics plus sine/cosine of the IST start hour. Keep the original coefficients. Compare every method at both fixed cutoffs. The lower cutoff is the earlier 4:1 illustrative screening cost, not a safety threshold. Designate 0.20 as primary and compare the weather model to the grouped rule at that same cutoff. Separately report the effect of changing the cutoff. Use the previous check for research continuation, with 2,000 paired calendar-week block draws (seed 5209) and at least eight weekly blocks plus 30 positive and 30 negative windows per period. Preserve both scored windows on failure. No retuning or operational promotion.

## Outcome after 9a0cc4b

The candidate caught 65/101 positives and raised 87 false alarms at the primary cutoff. The grouped rule reached 64/101 with 89 false alarms. In June–September it caught three more positives than the candidate. Both intervals include zero. The 50% cutoff comparison and all reference methods remain visible in the app. Full results appear in [the release review](V52-RESULTS.md). No retraining on either test period, no route changes.

Review identified three issues. Geocoded reports lack verified negatives. The street display therefore reports coverage and missed positives only. The first map view clipped the western marker, corrected by expanding its view and checking marker bounds. The weather provider includes generation time in the response. Byte equality remains the default. There is now an explicit option to check an exact canonical JSON digest after removing only the valid generation duration field from the four forecast files. A changed forecast still fails.

## Reproduce from original inputs

Run the following from the source root after installing dependencies. Optional model fitting used Python 3.12.16 with numpy 2.3.5, scipy 1.17.0, pandas 2.2.3, pyarrow 25.0.1 and scikit-learn 1.8.0. Existing files are never overwritten. Use a new working directory for each run. The code verifies source identities before loading. The two score commands use the committed fitted files, which must match the recreated fits.

~~~sh
set -eu
export OPENBLAS_NUM_THREADS=1
tmp=$(mktemp -d)
raw="$tmp/raw"
python3 -B scripts/accuracy52.py fit "$raw" "$tmp/gauge.json" --fetch
cmp "$tmp/gauge.json" data/flow/gauge52.json
python3 -B scripts/accuracy52.py score "$raw" "$tmp/check.json" --fetch
cmp "$tmp/check.json" data/flow/check52.json
python3 -B -m scripts.airport52 fit "$raw" "$tmp/airport.json" --fetch
cmp "$tmp/airport.json" data/flow/airportFit52.json
python3 -B -m scripts.airport52 score "$raw" "$tmp/test.json" --fetch
cmp "$tmp/test.json" data/flow/airportTest52.json
npm run verify:data
npm run verify:accuracy
~~~

For local copies, point raw to the original seven inputs and omit --fetch. The filenames and hashes are in scripts/accuracy52.py, scripts/airport52.py and data/flow/inputs.json. If only Open-Meteo serialization or generationtime_ms varies, the airport commands accept --allow-timer-change and log the replacement hash. Any scientific difference requires a separate version and review. Do not replace frozen inputs. No new fetch is guaranteed. The offline integrity gate verifies the 24 packaged JSON files and independently regenerates the inspection lists. It cannot authenticate external measurements.
