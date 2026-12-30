# V6.1 · Which evidence can change tomorrow’s forecast?

30 December 2026 IST · CR-19 · Offline Velachery exercise only

**The defect affected the training input.** A checkpoint could influence a later prediction even when a missing or reused evidence reference kept it out of evaluation. The [plan](V61-PROTOCOL.md) preceded the change. No owner field data, private service operations or newly scored historical events were used.

## What changed

A valid entry needs a saved issue, a completed local day, the correct evidence type and an ID used only once across all records available at the cutoff. Matching ignores letter case. New entries must use fresh IDs. When older records collide, neither side is preferred. Superseded and withdrawn references stay reserved. A genuine correction with a fresh source restores only its own target. All originals remain available in the exported book.

The [learner](../src/flow/learn.ts) includes eligible checkpoint observations received strictly before each new issue. The current score report includes corrections through its review time. A later collision cannot change an earlier issue. The [independent comparison](../src/flow/local56.ts) additionally needs a separate matching sheet, consistent markers, agreement and reproduction of the forecast. These extra checks are never used to train the model. Gauge checks have their own score. Rainfall estimates and proxies supply no street outcomes.

## Reproduced defect and correction

The test started with eight synthetic checkpoint reports, five dry and three wet. Two wet entries shared a reference with different capitalization. The control removed those two records before issuing the next forecast.

| Measure | V6.0 behavior | V6.1 behavior |
|---|---:|---:|
| Matched by independent sheet review | 6 | 6 |
| Used for training | 8 | 6 |
| Dry / wet training counts | 5 / 3 | 5 / 1 |
| Later probabilities differing from the filtered control | 8 of 8 | 0 of 8 |

The [regression](../tests/eligibility61.test.ts) checks the complete next issue, including weights, counts and all probabilities. It also exercises every pair of eight checkpoints in both record orders. An initial expectation incorrectly treated a late correction as if it had arrived first. Online updates depend on receipt order, so the corrected control uses the actual later timestamp. An older two-target fixture also needed distinct evidence IDs to describe two independent outcomes. The new conflict tests cover reuse explicitly.

The [additional replay](../scripts/replay61.ts) generated 200 synthetic histories with seed 6101. It independently scanned each target and its ID history across 3,600 cutoffs, checking eligible rows, training counts and score sizes. It found no discrepancy or mutation. These are deterministic software checks. They cannot verify the authenticity of reports, independent human review or street-level accuracy.

## Reproduce

From a clean checkout, follow [README](../README.md) for Node 24, npm and Chromium. Run the normal test suite and the offline checks below. The last loop uses a POSIX shell.

~~~sh
python3 -B -m unittest discover -s tests -p 'test_*.py' -v
npm run check
node scripts/validate-artifact.mjs --offline
mkdir -p verification
for n in 59 60 61
do
  node_modules/.bin/esbuild scripts/replay$n.ts --bundle --platform=node --outfile=verification/replay$n.cjs || exit 1
  node verification/replay$n.cjs || exit 1
done
~~~

The paired intervention and storm replays matched the earlier V6.0 logs byte for byte. The [judge walkthrough](evidence/JUDGE-GUIDE.md) now uses the current as-drawn network. In the 120 mm, six-hour H+3 exercise, the combined intervention reduces unmatched requests by 474 and increases them in two neighbourhoods. The earlier reduction of 579 belongs to a different network.

## Phone and desktop review

In headless Chromium 143 the original field table overflowed its container by 467 px at 320 px. The revised layout kept all 80 cells, zero horizontal overflow and a combined 2,846 unmatched requests at 320, 360, 390, 412, 600, 768, 900, 960, 1024 and 1440 px. Keyboard selection still focuses the area. An offline browser exercise preserved original labels and issues during correction, blocked another reused ID and reduced the held count from three to two. These were simulated viewport tests. Other large research tables and physical devices need separate review.

## Limits and rollback

- Distinct identifiers alone cannot establish distinct sources. No claimed improvement in real-world accuracy, routing or evacuation outcomes. The learner remains experimental.
- An old prediction trained on an ineligible outcome may fail strict replay. It stays visible and unchanged. Corroboration withholds it. Keep the original book and any pre-correction exports privately.
- The prior [V6.0 revision](https://github.com/APerumalRaj/GFG-Build-with-Codex/commit/c9095005720fec96386a4587dce7170fc35d029d) is available for an isolated comparison. Do not use its older eligibility rule for new evidence. No deployment, operational decision, private forecast write or competition submission was made.
- See [check records](evidence/CHECKS.md), [publication scope](evidence/PUBLICATION-SCOPE.md) and [readiness](evidence/RELEASE-READINESS.md) for release verification and outstanding decisions.
