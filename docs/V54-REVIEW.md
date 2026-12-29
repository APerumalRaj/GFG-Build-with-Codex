# CR-11 · Review of the locked findings

The protocol bae0e8d and calibration 775cb6c preceded first-score.log. The two evaluation periods are now retired. Do not change station selection, thresholds, weights or dates after seeing the results.

Of 528 possible pairs, 419 were comparable. Of these, 324 changed. All methods used identical cases. One period at Ambattur is absent. On 11 scorable station-period comparisons, V5.4 had lower overall MAE in 11 than the frozen V5.3 weather regression, but against no change there were five improvements, five ties and one loss. Against the daily median there were six improvements, two ties and three losses. Zero-free sensitivity did not change the ordering against either main comparator.

Only MGR Canal met the two-period research screen. The later period's interval lower bound of 0.00304 above no change is small. Both maximum misses at MGR tied no change. Korattur improved on average with intervals spanning zero. Padi Kuppam worsened by 4% in A. No post hoc substitution. Three station-period comparisons had higher error than the weather model on large changes. Of only 29 cases with forecast mean at least 5 mm, the candidate lost to V5.3 for one station-period mean. The weather context is a forecast. No local gauge outcome is available to assess these dates.

## Review actions

Cross-check the clock, denominators, reconstructed V5.3 weather values, training choices, intervals and results using a separate implementation. Add an executable offline rule check for the actual browser calculation. Expose missing periods and subsets. Explain why large drops in error versus a weak comparator cannot demonstrate street-level accuracy. Explicitly restrict every output to retrospective research. No production model promotion or service change.

## Reproducibility and second check

The secondary implementation scripts/reference54.py resolves station IDs from the frozen coordinates, parses UTC times independently with the standard library, reads column batches with pyarrow, recalculates the two original regressions and uses NumPy order statistics. It recomputes calibration choices, paired errors, missing counts, percentiles, worst errors and weekly intervals. The calculator option compares all 419 TypeScript estimates. The two code paths share source records, reference coefficients and test definitions. They cannot detect a common physical error in a source instrument.

The normal software check uses no raw datasets. For raw replication, start at the root with npm ci completed. The observed environment was Python 3.12.16, pandas 2.2.3, pyarrow 25.0.1 and NumPy 2.3.5. Check lawful access before retrieving the eight files listed in scripts/sources54.json. The archive contains source identities and aggregate derivatives only. Use a fresh directory outside the checkout. With exact local inputs, set raw to the input directory and use the following commands.

~~~sh
set -eu
work=$(mktemp -d)
python3 -B -m scripts.levels54 fit "$raw" "$work/fit.json"
cmp "$work/fit.json" data/flow/levelsFit54.json
python3 -B -m scripts.levels54 score "$raw" "$work/test.json"
cmp "$work/test.json" data/flow/levelsTest54.json
node_modules/.bin/esbuild src/flow/levels54.ts --bundle --platform=node --outfile="$work/rules.cjs"
python3 -B -m scripts.reference54 "$raw" --calculator "$work/rules.cjs"
~~~

For network retrieval use an empty raw directory and append `--fetch --allow-timer-change` to each levels54 invocation and `--allow-timer-change` to the reference invocation. The normalized check permits variation of generationtime_ms in weather JSON only. The local replay used exact bytes without either option. The score command reads the committed calibrated rules. Stop if either byte comparison fails. Source updates and runtime differences can prevent reproduction. No automatic replacement of a changed API response is allowed.

The structural check in scripts/verify54.mjs also reconciles calibration, selected rule, per-period denominators, nonnegative errors, valid intervals, release fingerprints and the declared decision. A disposable copy with an altered MAE and refreshed manifest was correctly rejected. tests/test_levels54.py checks acquisition timing and exclusion semantics. tests/levels54.test.ts exercises calculator and report behavior. tests/flow.spec.ts checks all 60 station, period and filter combinations in a headless browser.
