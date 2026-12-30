# V6.0 · Can we tell whether learning helps?

30 December 2026 IST · CR-18 · Velachery rehearsal only

**Street accuracy remains unknown.** We had no new independently corroborated street outcomes for this review. The learner remains experimental. No changed weights, street forecasts, hydraulic calculations, navigation advice, live service writes or official decisions follow from the review.

## Why count storms?

Eight checkpoint reports during the same storm can reflect one weather system. A storm with better documentation can dominate a score averaged over rows. [Our protocol](V60-PROTOCOL.md) was recorded in 54b67c1 before implementation 6be3af2. The [prior prospective plan](PROSPECTIVE-EVALUATION.md) sets the research thresholds.

The following are deliberately invented examples. They establish how the comparison behaves.

| Check | Observed software result | Interpretation |
|---|---|---|
| Four-day example | 17 of 32 checkpoint-days matched, 15 unknown. One missing forecast and one missing sheet overlap on the same day. | Two complete episodes produced 16 primary rows. One additional row is diagnostic only. |
| Primary scores | One wet and one dry episode. Both models scored 0.16596148 Brier loss, missed 3 wet checks and correctly identified 13 dry checks. | Neither complete episode had earlier learning. A zero difference and zero-width interval say nothing about future performance. |
| Unequal group sizes | With 8, 1 and 1 hypothetical checks, fixed minus saved loss is +0.5250 by row and −0.1167 by episode. The paired interval spans −0.80 to +0.80. | Weighting can reverse the apparent winner. This arithmetic stress test bypasses the completeness rule and does not qualify as three street episodes. |
| Learning within one storm | A separate test grouped three complete days together. All 24 checks matched, zero episodes were eligible. | The third forecast had already learned from the first day. |
| Withdrawal | Removing one confirmation reduced 17 matches to 16 and two complete groups to one. The interval disappeared. | Reviewing just before the correction retained the original result. |

In the unequal-size check the three changes in loss are +0.80, −0.80 and −0.35. The [replay](../scripts/replay60.ts) computes reference loss separately from the app and enumerates all 27 resamples to verify both interval endpoints. Positive values favor the saved probabilities. This is a software cross-check by the developer. Independent scientific replication and an authority trial are outstanding.

## Reproduce the example

Open the single HTML file offline. Choose **Validation → Run synthetic example → Inspect all matches**. Save the aggregate review, verify its synthetic label and use **Clear review**. Exported example time is a fixture clock. No data are written to the forecast log. To run the arithmetic check after dependency installation, use the following commands.

~~~sh
npx esbuild scripts/replay60.ts --bundle --platform=node --outfile=verification/replay60.cjs
node verification/replay60.cjs
~~~

## Review genuine records privately

1. Plan a continuous window of 1 to 120 days. Before opening results, document storm boundaries, relevant periods outside either end of the window, dry coverage, locations and independence of reviewers. Never split one storm to increase the group count. Keep the plan and dated source evidence privately.
2. Open **Validation → Review my forecasts**. Select the current log or use **Forecast log → Export log** and select that JSON. Files are processed locally. An export must pass the existing integrity checks. A file alone cannot establish when or by whom it was created.
3. Download the calendar. It spans up to the latest 120 days ending at the last completed saved issue. Include any planned leading and trailing gaps yourself. Keep the header `day,episode`. Use consecutive YYYY-MM-DD dates and a continuous anonymous ID per group, such as S01 for every day of a single storm. The template does not assign groups.
4. Use one original report sheet per observed day. Keep its date, receipt stamp, checkpoint and notice. Require two distinct sources that agree on the same marker and a confirmed book entry. Check these manually. Use opaque references. A measured positive depth supports a wet report. A measured zero requires coverage for the whole day to support dry. Leave incomplete records unknown. Rain totals, estimated outcomes, missing reports and unauthenticated photographs cannot establish an all-day dry street.
5. Confirm grouping and source checks. Review missingness, corrections, withdrawals, lead, excluded reports, misses and false flags. Different references do not prove independence. The app checks agreement, uniqueness and consistent markers across sheets. The log alone cannot prove marker placement. Exports include checkpoint-level aggregates, which can be revealing in small samples. Keep them private pending disclosure review.

Each complete episode gets the same weight. Loss is mean squared probability error within an episode, averaged across eligible episodes. The main miss counts are checkpoint counts within those episodes. Diagnostic tables weight matched rows individually. Intervals use 4,000 paired resamples with seed 6001 and nearest-rank 2.5% and 97.5% endpoints. Shared weather, selective reporting and clustering may make even these intervals overconfident.

The research screen holds on any incomplete or contaminated group, fewer than 30 wet or 30 dry episodes, gain below 0.02, a missing or nonpositive lower bound or more missed wet checks. These are provisional comparison rules for one pilot. Even favorable numbers require independent review. No model is automatically enabled.

## Pending research observations

- The separate four-reservoir receipt targeting 30 December was reproduced from the preceding inputs. Check no earlier than 31 December 2026 at 00:00 IST under the original V5.5 method.
- The original V5.7 airport method captured a research forecast at 08:02:19 IST on 30 December, about 28 minutes before the observation interval started. Both forecast inputs were fetched again and reproduced the receipt. The interval ends at 08:30 IST on 31 December. The scoring rule waits until 1 January 2027 at 00:00 IST and requires an eligible station report. An airport report code is a separate research target.
- Both checks rejected early scoring. No street label came from either study. No original source downloads, owner records or reporter identities are distributed. Two scheduler entries marked `no_update` cannot demonstrate a successful forecast write. The owner-private service was not queried or changed.

For the next review, preserve the original predictions, check the due reports separately, and collect independent wet and dry evidence with verified timestamps. A fresh geographic group is still needed before transfer claims. No historical window has been reopened for tuning.
