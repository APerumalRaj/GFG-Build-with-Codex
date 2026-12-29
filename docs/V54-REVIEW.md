# CR-11 · Review of the locked findings

The protocol bae0e8d and calibration 775cb6c preceded first-score.log. The two evaluation periods are now retired. Do not change station selection, thresholds, weights or dates after seeing the results.

Of 528 possible pairs, 419 were comparable. Of these, 324 changed. All methods used identical cases. One period at Ambattur is absent. On 11 scorable station-period comparisons, V5.4 had lower overall MAE in 11 than the frozen V5.3 weather regression, but against no change there were five improvements, five ties and one loss. Against the daily median there were six improvements, two ties and three losses. Zero-free sensitivity did not change the ordering against either main comparator.

Only MGR Canal met the two-period research screen. The later period's interval lower bound of 0.00304 above no change is small. Both maximum misses at MGR tied no change. Korattur improved on average with intervals spanning zero. Padi Kuppam worsened by 4% in A. No post hoc substitution. Three station-period comparisons had higher error than the weather model on large changes. Of only 29 cases with forecast mean at least 5 mm, the candidate lost to V5.3 for one station-period mean. The weather context is a forecast. No local gauge outcome is available to assess these dates.

## Review actions

Cross-check the clock, denominators, reconstructed V5.3 weather values, training choices, intervals and results using a separate implementation. Add an executable offline rule check for the actual browser calculation. Expose missing periods and subsets. Explain why large drops in error versus a weak comparator cannot demonstrate street-level accuracy. Explicitly restrict every output to retrospective research. No production model promotion or service change.
