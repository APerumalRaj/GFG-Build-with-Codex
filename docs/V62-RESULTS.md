# V6.2 field companion · Evidence review

31 December 2026 IST · CR-22 · Software verification only. Review the [frozen rules](V62-PROTOCOL.md) and [operator guide](V62-FIELD.md). The first V6.2 implementation at `6637e945853e93f89fdf430d24f8fff3548b9298` preserves the V6.1 simulator. The companion adds a separate evidence workflow. The branch does not change model weights, data, public warnings, live automation or service access.

## What a reviewer can establish

- The forecast book has at most one structurally valid paired issue per day. The reader lists missing dates between the earliest issue and today. Tomorrow remains pending if absent.
- A prospective receipt binds issue time, the two full weather series, model state, outputs, date and eight fixed markers to a digest. A later comparison reproduces the issue using the original learning cutoff and checks that the same receipt can be reproduced. A changed final weather hour is detected even if it does not affect the daily total.
- Eight checkpoints stay in the denominator. Comparisons require a completed IST day, a separate attested sheet, matching fixed markers, distinct evidence and agreement with current eligible outcomes. Shared IDs, spot observations claiming a dry day, withdrawn confirmations and disagreements are held.
- A separate private readback was consistent with scheduled issuance and a later rainfall estimate for a different day. No complete scheduled issue-to-independent-street pair is established. No authorized independent observations were available for scoring. Estimates, gauge values and synthetic records cannot supply those labels. No prediction-accuracy claim or improvement in judging marks follows.

## Corrections retained

1. The first targeted test run failed at import before implementation. No test passed in that run. The missing module was then implemented.
2. TypeScript rejected two lookups with a broad string key. The inventory now has a closed set of five phases. The repeated compiler check passed.
3. Visual review caught a duplicate file input despite passing interaction checks. A new visibility assertion failed on the old stylesheet. Excluding hidden inputs from the display rule removed it. All five browser workflows then passed, including 320, 390, 768 and 1280 pixel widths.

## Focused observations

The four-day synthetic fixture defaults to the partial day. One checkpoint matched and seven remained unknown. Its fixed Brier loss was 0.00995 and the issued loss was 0.01065, rounded to five decimals. The issued result was worse on that single simulated dry report. One artificial pair cannot establish forecast skill. Another example day has eight matched records. The absent issue has no score.

In a separate local arithmetic check, 24 synthetic trials with recurring combinations of changed markers, withdrawals, missing confirmations, reused IDs, missing verification and reversed values produced 48 method comparisons. Counts, misses, false flags and loss agreed with a direct calculation, within 1e-12 for loss. The source remained unchanged. These are regression checks, not independent observed events.

## Clean checkout checks

Node 24.24.0, npm 11.21.3, Python 3.12.16 and headless Chromium 143 on Linux. The build used `npm ci --prefer-offline --no-audit --no-fund`. Browser sizes are emulated.

| Check | Measured result |
|---|---|
| `python3 -B -m unittest discover -s tests -p 'test_*.py' -v` | 70 passed |
| `npm run check` | Exit 0. Ten closure tests, 217 Vitest checks and 82 Playwright workflows passed. Data, history and accuracy checks passed. |
| `node scripts/validate-artifact.mjs --offline` | V6.1 credits, module, style and structure passed |
| Existing replay scripts 59, 60 and 61 | Outputs identical to the retained earlier run |
| V6.2 component of the complete run | Seven Vitest checks and five browser workflows. These are included above. |
| Standalone companion | Repeated five browser workflows against the supplied file, matched clean build. No HTTP requests or web storage entries seen in the tested file workflow. |
| SHA-256 · frozen simulator | `48a8e26e4d3dfdb9fdd5fbf5cea9c0739c2b40f126c8abccf442d4dd71ac3956` |
| SHA-256 · field companion | `0f59b83f838d16c01bef6be7773649caaa1ad81fcad3b9fbc6818a523415f83e` |

The local run retained a clean checkout. The seven V6.1 preparation checks remain separate from the nine open closure items. GitHub main was observed at c909500. The connector rejected a write (HTTP 403). A direct Git transport failed certificate verification. No publication, branch update or current hosted CI pass is claimed. Verify the pushed SHA, CI and artifact independently when access is available.
