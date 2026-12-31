# V6.1 release check · CR-20

31 December 2026 IST · Offline planning rehearsal · No emergency use

## A short demonstration with one decision

Would fewer unmatched shelter requests at district level mean that every area benefits? Start with a fresh local copy of the standalone HTML. Leave the as-drawn network, 120 mm in six hours and H+3 selected. Run the paired stress test. Export the comparison before changing controls.

| Same selected inputs | Unmatched requests | Change from current |
|---|---:|---:|
| Current controls | 2,846 | — |
| Clear local drains | 2,752 | 94 fewer |
| Clear and pump at 500 L/s | 2,372 | 474 fewer |

Two areas have **more** unmet requests under the combined option. Check Baby Nagar and AGS Colony before inferring any local benefit. The selected plan and the compound case have different baselines. Under compound stress, clearing alone goes from 6,961 to 7,152 unmatched. These are assumptions in a rehearsal, not counts of real people. See the [walkthrough](evidence/JUDGE-GUIDE.md#two-minute-walkthrough) and [original exercise results](V59-RESULTS.md).

The [timed worksheet](REVIEWER-TRIAL.md) deliberately reuses a frozen V4.1 exercise with a different drainage network. Its 579 reduction remains valid only for that study. Rewriting those questions would break comparability. The new [browser check](../tests/release61.spec.ts) uses the downloaded results to verify the V6.1 key in both guides. It also checks local losses and the separate stress reversal.

Run **Validation → Run synthetic example**. Only 17 of 32 checkpoint-days match. Fifteen remain unknown. Two eligible episodes contain three wet checks that both methods miss. Keep the research hold. No field observations are required. See [eligibility and cutoff controls](V61-RESULTS.md).

## One prospective comparison, scoped to reservoir storage

The four-reservoir receipt issued on 29 December at 13:13 IST targeted 30 December. The single comparison on 31 December after the target closed used the unchanged [receipt method](../scripts/checkpoint55.py). The receipt digest, frozen model and all four normalized input tables had to match. A first reproduction using the earlier incomplete 29 December download failed. The later stored issue-time inputs reproduced the original receipt. No forecast was replaced.

No site met the one-day increase of at least 1% of capacity. All four model flags and all four repeat flags were negative. Mean probability loss (Brier) was 0.002627 for the model and 0 for repeat, where lower is better. A separate parser checked both dates against the [Chennai Metropolitan Water Supply and Sewerage Board](https://cmwssb.tn.gov.in/lake-level?date=30-12-2026) reports. No event recall can be measured. One day of four related negatives provides no basis for promotion. Original receipt time is locally documented, without an independent timestamp authority. This manual research comparison establishes no street condition or unattended forecast cycle.

The [airport study](V60-RESULTS.md) is a different target. Its earliest review is 1 January 2027 IST and only if an eligible report exists. Do not score it early.

## Reproduce and verify

Use the [root setup](../README.md#run-v61) with Node 24, Python and Chromium. From the repository root, run the [complete commands](V61-RESULTS.md#reproduce). After the build:

~~~sh
node scripts/release-proof.mjs verification/release.json
node_modules/.bin/playwright test tests/release61.spec.ts
~~~

Compare the revision and artifact SHA-256 with the selected commit and separately saved run receipt. The [workflow](../.github/workflows/ci.yml) includes this test via Playwright discovery. Always check the [run for the exact commit](https://github.com/APerumalRaj/GFG-Build-with-Codex/actions/workflows/ci.yml). A successful earlier run is insufficient.

The original offline candidate at 84d679e is the product-code rollback point. The expected HTML SHA-256 is `48a8e26e4d3dfdb9fdd5fbf5cea9c0739c2b40f126c8abccf442d4dd71ac3956`. This closure changes only tests and documentation. Reject any unexplained difference. Keep the participant evidence pack, owner log, source pages and personal screenshots separate. Check [publication limitations](evidence/PUBLICATION-SCOPE.md) before distribution. No change to the hosted service, no dispatch and no entry submission.
