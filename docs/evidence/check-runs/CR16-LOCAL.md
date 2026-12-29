# CR-16 local regression evidence

Selected observed output from the reconstructed source revision b40b4285a3f5232aa1d2f8ec9647aa11196eafaf before documentation-only publication edits. The complete run is retained privately. These are actual local tests, not hosted CI. No raw data, private absolute paths, credentials or device-code records are in these excerpts.

Commands: npm ci --no-audit --no-fund --prefer-offline; python3 -B -m unittest discover -s tests -p `test_*.py` -v; npm run check with compatible local Chromium; node scripts/validate-artifact.mjs --offline; byte compare with saved V5.8 HTML.

Private complete log SHA-256: `a8c5416824f02a3252e7bf6001454b35f875b50e8ab0cc9a9a3d9e9d930879ae`.

```text
2026-12-30T00:10:56+05:30
b40b4285a3f5232aa1d2f8ec9647aa11196eafaf
v24.24.0
Python 3.12.16
Chromium 143.0.7499.0
test_chronology (test_accuracy52.Accuracy52.test_chronology) ... ok
test_cutoff_cost_and_tie (test_accuracy52.Accuracy52.test_cutoff_cost_and_tie) ... ok
test_duplicate_and_empty_stations (test_accuracy52.Accuracy52.test_duplicate_and_empty_stations) ... ok
test_feature_time_and_missingness (test_accuracy52.Accuracy52.test_feature_time_and_missingness) ... ok
test_geo_duplicates_bounds_and_mask (test_accuracy52.Accuracy52.test_geo_duplicates_bounds_and_mask) ... ok
test_reject_invalid_and_duplicate (test_accuracy52.Accuracy52.test_reject_invalid_and_duplicate) ... ok
test_undefined_and_zero_are_distinct (test_accuracy52.Accuracy52.test_undefined_and_zero_are_distinct) ... ok
test_mismatch_fails_closed_before_public_file_is_written (test_accuracy52.WeatherReproduction52.test_mismatch_fails_closed_before_public_file_is_written) ... ok
test_only_provider_generation_time_can_change (test_accuracy52.WeatherReproduction52.test_only_provider_generation_time_can_change) ... ok
test_agreement_group_and_separation_of_clock (test_accuracy52.WeatherWindows.test_agreement_group_and_separation_of_clock) ... ok
test_partial_negative_and_nonfinite_windows_rejected (test_accuracy52.WeatherWindows.test_partial_negative_and_nonfinite_windows_rejected) ... ok
test_rain_requires_all_reports (test_accuracy52.WeatherWindows.test_rain_requires_all_reports) ... ok
test_boundaries_same_instant_two_different_runs (test_clock57.Clock57.test_boundaries_same_instant_two_different_runs) ... ok
test_duplicate_or_incomplete_observation (test_clock57.Clock57.test_duplicate_or_incomplete_observation) ... ok
test_invalid_timestamps_fields_and_grid (test_clock57.Clock57.test_invalid_timestamps_fields_and_grid) ... ok
test_model_requires_contrasts_and_enough_cases (test_clock57.Clock57.test_model_requires_contrasts_and_enough_cases) ... ok
test_original_precipitation_codes (test_clock57.Clock57.test_original_precipitation_codes) ... ok
test_pair_cutoff (test_clock57.Clock57.test_pair_cutoff) ... ok
test_rare_events_and_no_support (test_clock57.Clock57.test_rare_events_and_no_support) ... ok
test_changed_and_all_have_distinct_denominators (test_history51.Momentum.test_changed_and_all_have_distinct_denominators) ... ok
test_error_updates_match_least_squares (test_history51.Momentum.test_error_updates_match_least_squares) ... ok
test_insufficient_or_stationary_history (test_history51.Momentum.test_insufficient_or_stationary_history) ... ok
test_current_rain (test_history51.Reports.test_current_rain) ... ok
test_disagreement_missing_pressure_and_wrong_station (test_history51.Reports.test_disagreement_missing_pressure_and_wrong_station) ... ok
test_run_hour_endings_and_time_integrity (test_history51.Reports.test_run_hour_endings_and_time_integrity) ... ok
test_trends_and_recent_weather_are_not_current (test_history51.Reports.test_trends_and_recent_weather_are_not_current) ... ok
test_exclusions_and_calendar_support (test_levels54.PairedStudy.test_exclusions_and_calendar_support) ... ok
test_fresh_periods_and_rolling_history (test_levels54.PairedStudy.test_fresh_periods_and_rolling_history) ... ok
test_future_and_duplicate_isolation (test_levels54.PairedStudy.test_future_and_duplicate_isolation) ... ok
test_gate_requires_both_baselines_and_changed_dates (test_levels54.PairedStudy.test_gate_requires_both_baselines_and_changed_dates) ... ok
test_incomplete_weather_excludes_every_method (test_levels54.PairedStudy.test_incomplete_weather_excludes_every_method) ... ok
test_interval_uses_observed_weekly_pairs (test_levels54.PairedStudy.test_interval_uses_observed_weekly_pairs) ... ok
test_robust_rules_and_missing_data (test_levels54.PairedStudy.test_robust_rules_and_missing_data) ... ok
test_selection_does_not_switch_to_calibration_winner (test_levels54.PairedStudy.test_selection_does_not_switch_to_calibration_winner) ... ok
test_unavailable_is_not_a_perfect_score (test_levels54.PairedStudy.test_unavailable_is_not_a_perfect_score) ... ok
test_zero_and_large_changes_remain_visible (test_levels54.PairedStudy.test_zero_and_large_changes_remain_visible) ... ok
test_dates_and_window (test_local56.LocalRain.test_dates_and_window) ... ok
test_first_week_no_update (test_local56.LocalRain.test_first_week_no_update) ... ok
test_future_and_lag_cannot_change_forecast (test_local56.LocalRain.test_future_and_lag_cannot_change_forecast) ... ok
test_hourly_bounds (test_local56.LocalRain.test_hourly_bounds) ... ok
test_incomplete_or_duplicate_gauge (test_local56.LocalRain.test_incomplete_or_duplicate_gauge) ... ok
test_thresholds (test_local56.LocalRain.test_thresholds) ... ok
test_calendar_comparison_keeps_disputed_and_dry_separate (test_local58.Local58.test_calendar_comparison_keeps_disputed_and_dry_separate) ... ok
test_duplicate_missing_clock_and_wrong_site (test_local58.Local58.test_duplicate_missing_clock_and_wrong_site) ... ok
test_early_missing_values_and_fixed_denominator (test_local58.Local58.test_early_missing_values_and_fixed_denominator) ... ok
test_intercept_root_and_shrinkage (test_local58.Local58.test_intercept_root_and_shrinkage) ... ok
test_no_positive_no_recall_and_no_promotion (test_local58.Local58.test_no_positive_no_recall_and_no_promotion) ... ok
test_rolling_error_ignores_unmatured_and_disabled_forecast (test_local58.Local58.test_rolling_error_ignores_unmatured_and_disabled_forecast) ... ok
test_strict_row_clock (test_local58.Local58.test_strict_row_clock) ... ok
test_calibration_cost_and_tie (test_rapid55.RapidStudy.test_calibration_cost_and_tie) ... ok
test_consistent_advance_windows (test_rapid55.RapidStudy.test_consistent_advance_windows) ... ok
test_exact_boundary_and_no_target_weather (test_rapid55.RapidStudy.test_exact_boundary_and_no_target_weather) ... ok
test_gate_and_missing_flow (test_rapid55.RapidStudy.test_gate_and_missing_flow) ... ok
test_missing_height_is_not_flat (test_rapid55.RapidStudy.test_missing_height_is_not_flat) ... ok
test_new_year_and_retired_dates (test_rapid55.RapidStudy.test_new_year_and_retired_dates) ... ok
test_one_receipt_timing_integrity_and_missing (test_rapid55.RapidStudy.test_one_receipt_timing_integrity_and_missing) ... ok
test_reject_negative_or_nonfinite (test_rapid55.RapidStudy.test_reject_negative_or_nonfinite) ... ok
test_unseen_dates_and_history (test_rapid55.RapidStudy.test_unseen_dates_and_history) ... ok
test_wrong_website_date (test_rapid55.RapidStudy.test_wrong_website_date) ... ok
test_zero_storage_skip_and_zero_rain_keep (test_rapid55.RapidStudy.test_zero_storage_skip_and_zero_rain_keep) ... ok
test_after_end_only_and_missing_not_dry (test_receipt57.Receipt.test_after_end_only_and_missing_not_dry) ... ok
test_late_early_or_backdated_run_cannot_be_captured (test_receipt57.Receipt.test_late_early_or_backdated_run_cannot_be_captured) ... ok
test_receipt_and_score_are_create_only (test_receipt57.Receipt.test_receipt_and_score_are_create_only) ... ok
test_error_denominators_and_ties (test_stations53.Station53.test_error_denominators_and_ties) ... ok
test_exact_day_offset_and_omission (test_stations53.Station53.test_exact_day_offset_and_omission) ... ok
test_horizon_uses_only_issue_levels (test_stations53.Station53.test_horizon_uses_only_issue_levels) ... ok
test_malformed_duplicate_and_missing (test_stations53.Station53.test_malformed_duplicate_and_missing) ... ok
test_no_promotion_from_too_few_or_flat_cases (test_stations53.Station53.test_no_promotion_from_too_few_or_flat_cases) ... ok
test_rain_clusters_keep_ambiguous_boundaries_out (test_stations53.Station53.test_rain_clusters_keep_ambiguous_boundaries_out) ... ok
test_windows_keep_gaps (test_stations53.Station53.test_windows_keep_gaps) ... ok
Ran 70 tests in 0.389s
OK
> crisisroute@0.5.8 check
> crisisroute@0.5.8 verify:data
> crisisroute@0.5.8 verify:history
> crisisroute@0.5.8 verify:accuracy
> crisisroute@0.5.8 test
 Test Files  14 passed (14)
      Tests  190 passed (190)
> crisisroute@0.5.8 build
> crisisroute@0.5.8 test:browser
  ✓   1 tests/district.spec.ts:41:1 › desktop, area overrides and capacity changes reach both exports (4.3s)
  ✓   2 tests/district.spec.ts:68:1 › road controls, strict access, policy comparison and undo (6.2s)
  ✓   3 tests/district.spec.ts:93:1 › handset search, field reports and supplies (2.7s)
  ✓   4 tests/district.spec.ts:111:1 › forecast success then malformed network and invalid local scenario keep last inputs (4.3s)
  ✓   5 tests/district.spec.ts:136:1 › saved weather JSON, moved centre and narrow screen (2.5s)
  ✓   6 tests/drill.spec.ts:40:1 › closed shortcut, allocations, order reversal, shortage and what-if undo (2.4s)
  ✓   7 tests/drill.spec.ts:68:1 › 26 minute boundary, no path and unused places (2.6s)
  ✓   8 tests/drill.spec.ts:90:1 › JSON, readable report, reset, replay and forged totals (3.4s)
  ✓   9 tests/drill.spec.ts:110:1 › invalid and oversized files, invalid editor values and preservation (3.3s)
  ✓  10 tests/drill.spec.ts:129:1 › second network, guide, expanded map, zero populations and zero capacity (2.6s)
  ✓  11 tests/drill.spec.ts:151:1 › narrow keyboard drill reaches controls in tab order (2.3s)
  ✓  12 tests/drill.spec.ts:174:1 › map labels and controls stay separate on narrow and desktop layouts (7.0s)
  ✓  13 tests/drill.spec.ts:191:1 › custom network without map and more than three villages (1.6s)
  ✓  14 tests/flow.spec.ts:22:1 › map exclusions, intervention and exported totals agree (10.5s)
  ✓  15 tests/flow.spec.ts:51:1 › phone inputs, field assignments and held-out replay (6.1s)
  ✓  16 tests/flow.spec.ts:72:1 › tomorrow, reload, proxy, verification and next lock on a simulated clock (10.1s)
  ✓  17 tests/flow.spec.ts:169:1 › invalid feed keeps the running exercise and does not make a record (3.0s)
  ✓  18 tests/flow.spec.ts:184:1 › corrupt local book stays untouched while the independent simulation remains usable (5.5s)
  ✓  19 tests/flow.spec.ts:200:1 › V5 compares identical storms, keeps inferred links explicit and identifies the briefing (9.0s)
  ✓  20 tests/flow.spec.ts:226:1 › V5 follows a named path, inspects returns and marks the inferred map on a phone (8.4s)
  ✓  21 tests/flow.spec.ts:247:1 › V5 inlet settings and zero rain leave no phantom release or field priority (6.6s)
  ✓  22 tests/flow.spec.ts:260:1 › V5.1 keeps later evidence separate from independent choices and exports both (3.2s)
  ✓  23 tests/flow.spec.ts:296:1 › V5.1 opens the selected archived run at H+19 and leaves the book untouched (5.4s)
  ✓  24 tests/flow.spec.ts:319:1 › V5.1 shows unresolved stress, opens a matched scenario and fits phone widths (4.0s)
  ✓  25 tests/flow.spec.ts:342:1 › V5.1 shows failed correction and transfer trade-offs with a traceable error (3.9s)
  ✓  26 tests/flow.spec.ts:363:1 › V5.2 compares equal airport cohorts and exports both cutoffs privately (3.3s)
  ✓  27 tests/flow.spec.ts:397:1 › V5.2 separates gauge from flood and exposes severe misses and bins (2.7s)
  ✓  28 tests/flow.spec.ts:412:1 › V5.2 compares spatial coverage, marks misses and keeps tolerances visible (2.0s)
  ✓  29 tests/flow.spec.ts:443:1 › V5.2 keeps unknown evidence separate from an empty book and does not write (4.6s)
  ✓  30 tests/flow.spec.ts:459:1 › V5.2 inspection pages and expanded calibration fit phone and desktop (5.8s)
  ✓  31 tests/flow.spec.ts:473:1 › V5.3 explores errors, dates and heavy rain without a network connection (2.2s)
  ✓  32 tests/flow.spec.ts:500:1 › V5.3 contrasts outlet restrictions at fixed demand and retains the current drill (5.2s)
  ✓  33 tests/flow.spec.ts:537:1 › V5.3 holds unsupported dry or unpaired street evidence and erases stale previews (3.6s)
  ✓  34 tests/flow.spec.ts:567:1 › V5.3 links a private CSV to a frozen simulated issue and exports no evidence identifiers (7.1s)
  ✓  35 tests/flow.spec.ts:638:1 › V5.3 holds mobile layouts across evidence, drains and data entry (14.1s)
  ✓  36 tests/flow.spec.ts:655:1 › V5.4 shows both comparisons and labels site-period coverage (4.3s)
  ✓  37 tests/flow.spec.ts:685:1 › V5.4 calculator uses only the selected site and clears stale estimates (3.6s)
  ✓  38 tests/flow.spec.ts:724:1 › V5.4 export agrees with both periods and contains no manual input (2.9s)
  ✓  39 tests/flow.spec.ts:746:1 › V5.4 keyboard access and narrow screens keep all results usable (4.8s)
  ✓  40 tests/flow.spec.ts:772:1 › V5.4 renders all station, period and subset combinations from the same release (7.5s)
  ✓  41 tests/flow.spec.ts:804:1 › V5.5 traces the largest storm miss in the original units (3.0s)
  ✓  42 tests/flow.spec.ts:821:1 › V5.5 all site and period counts agree with research artifacts (6.7s)
  ✓  43 tests/flow.spec.ts:859:1 › V5.5 checks survey evidence, resets stale results and stays private (3.9s)
  ✓  44 tests/flow.spec.ts:892:1 › V5.5 long labels and both tabs fit small screens (4.3s)
  ✓  45 tests/flow.spec.ts:921:1 › V5.6 shows the clock reversal and exports only station evidence (3.0s)
  ✓  46 tests/flow.spec.ts:938:1 › V5.6 shows the correct stress case and missing wet days at each gauge (5.4s)
  ✓  47 tests/flow.spec.ts:958:1 › V5.6 distinguishes a shut outlet from an unresolved path (2.9s)
  ✓  48 tests/flow.spec.ts:972:1 › V5.6 cross-checks private synthetic sheets, discards stale scores and never writes (15.4s)
  ✓  49 tests/flow.spec.ts:1061:1 › V5.6 all three views including expanded results fit eight viewport widths (5.2s)
  ✓  50 tests/flow.spec.ts:1084:1 › V5.7 opens with keyboard, exposes a miss, source exclusions and historical gaps (3.4s)
  ✓  51 tests/flow.spec.ts:1107:1 › V5.7 pairs synthetic cross-midnight readings and clears stale evidence without storage or calls (4.6s)
  ✓  52 tests/flow.spec.ts:1159:1 › V5.7 practice withholds scoring until both rounds and preserves anonymous answers (3.9s)
  ✓  53 tests/flow.spec.ts:1189:1 › V5.7 counterbalances order and does not score a change on incomplete practice (3.3s)
  ✓  54 tests/flow.spec.ts:1202:1 › V5.7 all three views at eight widths including the timed questions (4.7s)
  ✓  55 tests/flow.spec.ts:1235:1 › V5.8 changing cost keeps missed events and frozen decisions in the export (2.8s)
  ✓  56 tests/flow.spec.ts:1261:1 › V5.8 shows block failures, calibration and an empty wet sample explicitly (2.2s)
  ✓  57 tests/flow.spec.ts:1280:1 › V5.8 hypothetical survey overlays keep the drawn denominator, union coverage and worksheet distinct (3.7s)
  ✓  58 tests/flow.spec.ts:1327:1 › V5.8 local pilot intake excludes practice, repeats and contradictory summaries, retaining no uploads (4.8s)
  ✓  59 tests/flow.spec.ts:1384:1 › V5.8 three pilot views fit eight viewport widths (4.7s)
  ✓  60 tests/velachery.spec.ts:42:1 › real map, baseline, hourly scrub and playback (6.8s)
  ✓  61 tests/velachery.spec.ts:63:1 › historical disagreement, reports and access stress test (2.4s)
  ✓  62 tests/velachery.spec.ts:77:1 › manual intensity, assumptions and bad input (3.8s)
  ✓  63 tests/velachery.spec.ts:97:1 › area with no access, capacity, closures and undo (6.2s)
  ✓  64 tests/velachery.spec.ts:118:1 › road pressure, manual delay and closure, list and search (3.3s)
  ✓  65 tests/velachery.spec.ts:136:1 › coordinate search, cell exclusion, manual site relocation, map controls (3.3s)
  ✓  66 tests/velachery.spec.ts:152:1 › briefing, warning, offline JSON round trip and invalid upload (3.8s)
  ✓  67 tests/velachery.spec.ts:190:1 › weather uses an explicit request, rejects stale data and keeps last good model (mock) (2.5s)
  ✓  68 tests/velachery.spec.ts:220:1 › narrow display, map selection, keyboard and input dialog (2.6s)
  ✓  69 tests/velachery.spec.ts:238:1 › hourly review locates an actionable change and rechecks it on map (4.3s)
  ✓  70 tests/velachery.spec.ts:254:1 › neighbourhood names stay apart across phone and laptop widths (3.0s)
  70 passed (5.6m)
{"creditFiles":5,"format":"offline-html","bytes":2698129,"sha256":"8a360a7c482dd7ac2e0d7ef7d431078f9b3f412c1cd558799f542d6d3bb62ca6","note":"Artifact structure and identity only; use browser workflows to verify behavior."}
Portable artifact matches V5.8 byte for byte
2026-12-30T00:17:43+05:30
Exit status 0
```
