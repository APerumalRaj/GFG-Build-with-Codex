# CR-10 · Review of the frozen run

Protocol 669a234 and site-specific fits 9d61350 preceded this score. All CR-10 test dates are consumed. Cases overlap in weather forcing and may share errors. Six forecast requests resolved to the same pair of hourly series. Several dates can belong to one storm.

The weather model lost to no change in 11 of 12 site-period comparisons. Only Ganesapuram in the later block has lower overall mean absolute error, by 14.86%, and its interval spans zero. Its error on five ≥25 mm gauge-date pairs was higher than no change. Villivakkam and MGR are particular concerns. No site qualified. Stop fitting. More predictors cannot remedy unconfirmed datum, missing intervals or shifted coverage. The two numeric display options should retain all periods and include errors on the days when readings change.

On 491 of 618 possible site-days, initial and later readings could be matched. All 491 had dated nearby gauge entries. Thirty-three matched a ≥25 mm gauge label, falling to 31 on the previous date label. None can establish street flooding. Of five regional rain clusters, two have full three-day margins in the same period. Do not imply that the large late November event met the margins.

Next check the arithmetic with a second solver and count inputs outside the training range, as a post-score diagnostic only. Preserve all results. Build practical drainage comparisons and a separate street evidence quality gate. These changes must not affect the archived evaluation or daily predictions.

## Follow-up and reproducibility

The second solver reproduced all 36 error vectors for all, changed and ≥25 mm subsets. It uses the same parsers and feature construction, so a common input error is still possible. There were 107 pairs outside a training range for the initial level or recent change, 53 for weather and 155 for either or both. A range check is a diagnostic. The results cannot establish what caused the misses. The field comparison stays separate.

Use a new scratch directory outside Git. The recorded run used Python 3.12.16, pandas 2.2.3, pyarrow 25.0.1, numpy 2.3.5 and scikit-learn 1.8.0. Install these in an isolated environment for raw reproduction. The supplied scores, model hashes and validations work offline. Downloaded source records are omitted. See scripts/sources53.json for the ten URLs and hashes, and data/flow/SOURCES.md for provenance. Access, availability and rights must be checked before fetching or sharing records.

~~~sh
export OPENBLAS_NUM_THREADS=1
work=$(mktemp -d)
raw="$work/raw"
python3 -B -m scripts.stations53 fit "$raw" "$work/fit.json" --fetch --allow-timer-change
cmp "$work/fit.json" data/flow/levelsFit53.json
python3 -B -m scripts.stations53 score "$raw" "$work/test.json" --fetch --allow-timer-change
cmp "$work/test.json" data/flow/levelsTest53.json
python3 -B -m scripts.reference53 "$raw" --allow-timer-change
~~~

Stop if a comparison fails. The score command deliberately uses the checked-in fit. Fit downloads the registries, water table and forecast series. Scoring additionally needs the date-only gauge table. With exact cached files, point raw to their directory and omit both optional flags. The timer exception accepts only the pinned normalized forecast JSON after dropping the provider generation timer. The output paths must be unused. Archive changes, network failures and numeric library differences may prevent byte equality. Preserve any discrepancy. Repeating a computation only checks reproducibility.
