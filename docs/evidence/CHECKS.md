# CR-05 working check record
- 28 Dec 2026 IST, frozen baseline b44715b: npm ci via source dependency helper, npm run check (with existing compatible Chromium), 73 engine checks + 28 browser workflows passed, total browser time 51.9 seconds. Build matched original SHA-256. Private checks/baseline.log.
- Organizer rubric and both workshop screenshots inspected. Official page now publishes weights directly, superseding that availability statement in the original playbook. Preserve the original playbook byte for byte.
- Initial Library download interrupted by destination validation and then transfer-count mismatch. Relevant V4 files were present and evidence checksum verification succeeded. No unrelated material inspected; original files are unchanged.
- Tests written before the scoped implementation: red.log, 15 existing passed, 3 added failed. Missing attestation and corrupt-book acceptance were concrete existing gaps. The clock test also required the new injected-clock interface and initially threw an invalid-date exception. Do not misrepresent it as a measured midnight production incident.
- Targeted checks after changes: green1.log, 18/18 passed, 2.65s elapsed. The new tests cover bounded attestations, corrupt records, actual retrieval timestamps and local date rollover. Existing synthetic verification fixtures updated to use synthetic refs.
- Data integrity: npm run verify:data, 16 JSON files, 1,980 cells, 316 surveyed lines and 155 inter-cell transfers. Separate disposable tampered copy altered data/flow/final.json; check failed with exit 1 as expected (tamper.log). No scientific data retested or modified.
- Model configuration: current assistant model GPT-6.2 (current runtime identification, not a historical V4 setting). User-visible selector, exact effort, tokens and prior configurations unavailable. No deliberate switch in this milestone. Scope high-risk review and focused implementation/test. The owner can supply actual contemporaneous selector screenshots in later work. No effort or usage guessed.

- First complete regression after reliability edits: private checks/iteration1.log, 16 data hashes, 76 tests, 29 headless browser workflows, browser 48.7s, exit 0. Corrupt browser book remained byte-identical and simulation continued. No new scientific skill claimed.
- Separate-pass review identified an important residual problem: an erroneous attestation is locked permanently. Next iteration will support append-only correction or withdrawal; original forecasts and observations must remain immutable. Verify learning as of receipt timestamp and separate scores for current truth. Tests before edits.

- CR-05B red: amend-red.log, 18 passed, one new regression failed because the previous API rejected all duplicate day/target observations. Green: amend-green.log, 19/19 pass. A correction changes current score and future learning, but not earlier issue weights; withdrawal excludes that target without a false dry label; restoration is a new attestation. Invalid, replayed or reordered amendments fail book validation; earlier records remain intact.
- First full CR-05B regression: final.log, 77 tests and 29 browser workflows, browser 47.8s, exit 0. Extended the existing simulated-clock browser workflow to cover correcting wet to dry, withdrawal, reload and frozen later forecast; no real field label created.
- Release regression after added hosted-handler CAS conflict/replay/readback test and scoped formatting: release-check.log, 77 engine/integration tests and 29 browser workflows, 48.9s browser, exit 0. No numerical model, physical engine, map or historic holdout data changed. All 16 packaged data inputs verified. Original AGENTS text byte prefix and playbook exact comparison passed. Actual current model family recorded above; no new verified settings or switch.
- Release candidate is V4.1. Deployment, source push and persistence outcomes must be verified and recorded separately. No public release; no submission or new field data. Carrier ZIP omits hosting metadata. If observed service access/storage differs, stop without changing access or creating a new book.

## CR-06 • release checker and portable verification
Original (V4.1) hosted-only artifact checker fails against the intentionally portable package with missing Worker (exit 1); the --offline flag previously did not change mode. New explicit offline mode checks document structure and fingerprints artifact. Full hosted-checkout default validation passed; malformed offline fixture missing app module rejected (exit 1). A clean portable install/build initially passed 77 software tests but each browser workflow could not launch because the temporary Chromium executable was missing. Extracted the existing compatible browser dependency, reran the complete local check with CRISISROUTE_CHROMIUM=/tmp/chromium; all 77 software and 29 browser workflows passed (52 seconds browser), exit 0. Offline HTML exact SHA-256 03c05a4a2e1a8ab6c254e95b11cdbf8571aca5097e5d0f71e13181cd8339ca58 matches the previously saved V4.1 HTML. Full app, tests and data unchanged; this is preparation, not a new site version. Hosted GitHub Actions not run.

## CR-07 V5 · 28 December 2026 IST

- Protocol f5f7a64 preceded implementation. Earlier working baseline 956f154. An initial focused Vitest run correctly failed when a closed inlet still allowed 361,468 m³ cumulative transfer at H+12 under V4.1. The pre-change synthetic dated issue SHA-256 is frozen in tests/hydraulics.test.ts.
- Routing 44b0d44. Ran python scripts/prepare-network.py against three pinned files. Rebuilding reproduced network.json byte for byte. One deliberate whitespace mutation outside the repository triggered the source hash error before output. Original survey and four consumed evaluation files match 956f154. Focused Vitest runs passed 20 then 36 tests and TypeScript passed.
- UI and review f8cb05d. The first focused Playwright run passed 7/8. The export assertion used a pending download path. Awaiting the path fixed the test and the focused retry passed. Grouped disagreement by exact display name after counting individual road segment IDs. Reused simulations when scrubbing across time. Verified dense and phone views including eight widths from 320 to 1,440 pixels.
- Full local gate 13:21:14–13:23:01 IST with Node 24.24.0. CRISISROUTE_CHROMIUM and FLOW_SHOTS set outside source. npm run check verified 17 data hashes, passed 95/95 tests, compiled TypeScript, built production HTML and passed 32/32 Chromium workflows. Both node scripts/validate-artifact.mjs and its --offline mode passed. A separate npm ci, data check and build from an archive excluding .openai produced byte-identical 2,092,606-byte HTML. SHA-256 60dddde68697f4fe5331bca78779c906b97768b1fd5a89d01af48354dc370f7b.
- scripts/v5-experiment.ts and scripts/v5-reference.py produced the documented network comparison and synthetic reference result. See V5-RESULTS.md. No field validation or fresh measured forecast skill. Simulated time, fixtures and a prior private deployment do not demonstrate a new automated production run.
- Local project history and evidence retained privately. Site metadata showed one owner and no additional users or groups. V5 was never deployed. No actual model selector screenshot, verified effort, switch or per-task token report for this continuation. No public push or organizer score.

## CR-08 V5.1 · 28 December 2026 IST

- Baseline c3ddc38. Freeze 88e2275. First development test stopped at missing modules before implementation. Retain that failure. First pass failed the scientific gate. Second protocol fa4ce00. A Kochi preparation attempt rejected 12 negative hourly precipitation values. Exclude the six affected windows, recompute and reproduce data/flow/history51.json byte for byte. Rain, policy and sensor results are detailed in V51-RESULTS.md.
- d750a44 passed 15 targeted tests, tsc, all 19 input hashes and exact comparison of regenerated decisions51.json. Seven Python checks passed. Local verification uses Node 24.24.0 plus a compatible headless Chromium. Python preparation uses 3.12, pandas 2.2.3 and pyarrow 25.0.1.
- Four new browser workflows passed. Review found excessive visual emphasis on a withheld result. Propagate the warning into map and briefing, remove selection styling and show matched costs. At b4156ec, npm run check passed 110 TypeScript tests and 36 browser workflows. Later review found a hidden two-of-twelve signal for the November case, with no local outcome. Surface the longer time window separately and cover interpretation of unknowns.
- Final tested implementation da6e7d92a2652c112148531c672fa85310a7693f. python3 -B -m unittest discover -s tests -p test_history51.py -v passed 7/7. npm run check passed 19 hashed inputs, all 40 simulations with three trip choices each, 113/113 software tests, TypeScript, production build and 36/36 local browser workflows. The decision layout fits 320 through 1440 px at tested widths. The Python recalculation in the private supplement matched eight main weather rows. Deliberate mutation of the historical input in an isolated copy triggered rejection. No new learning or field result from these reruns.
- The first portable comparison failed after appending credits to data/flow/SOURCES.md. vite.config.ts embeds this file in the HTML template. A byte comparison proved the complete difference was the 1,859-byte escaped credits suffix. Retain clean-first-mismatch.log, first-receipt.json and mismatch-check.log. Rebuild after any credit change, even one that touches no application code.
- Corrected offline artifact passed structure validation. Size 2,276,443 bytes and SHA-256 1986a654000f5703f96b9c1c919ebfa03d6c8e8508264706a4bcbddb6da6b016. The full checkout Worker exported fetch. Structural checks establish neither publication nor persistence. Preserve Git and private evidence separately. CI gained an additional Python step. No hosted run observed.

## CR-09 · V5.2 · 28 December 2026 IST

Branch main, prior 72dbc3b, tested application a9f76ff. Full local check exit 0 with Node 24 and headless Chromium. Run from the checkout after setup in the README.

~~~sh
python3 -B -m unittest discover -s tests -p 'test_*.py' -v
npm run check
node scripts/validate-artifact.mjs --offline
~~~

- 19 Python, 124 Vitest and 41 browser workflows passed. The 24-input hash and structure gate, V5.1 replay, new exact ranking comparison, TypeScript compilation, Vite single file and worker generation passed. The full checkout also passed the worker structural check. This does not verify a deployment.
- Verified failure paths for duplicate gauge series, invalid weather and unusable observation data. Two pre-implementation missing module failures, a temporary test edit failure, an expected missing helper failure and a deliberately altered-byte rejection are retained privately. Restored tests and rechecked all four fitted and scored files after loader changes. Initial western map clipping corrected and rechecked.
- Refit and score details appear in [the reproduction notes](../V52-REVIEW.md). A separate computation matched 30 score rows and three spatial comparisons using shared archive parsing. There is no independent field validation.
- HTML fingerprint 6b021049c677873bae77e9f027bb50e576505b07e2db4044747775c46f8a8e85. Release receipt and clean source comparison live in the private supplement. Rollback uses the previously verified V5.1 offline file. Never replace an existing owner book during rollback.

## CR-10 · V5.3 local checks

- At 6722c44, Node 24.24.0 and Python 3.12.16, npm run check passed with 26 pinned data files, earlier replay gates, 135 tests, production build and 46 browser workflows. The full Python discovery suite passed 26 tests. See final.log. No hosted CI assertion.
- First archive test and first TypeScript test lacked their modules. A malformed test fixture had two CR bytes. Corrected the fixture. Browser run one passed 4/5. Added explicit accessible form names. Visual review exposed mismatched map colours. A new failing legend check preceded the correction. All 5/5 targeted workflows passed, including three views at seven widths.
- Fixed protocol, fit and evidence retained. Two later periods failed the joint test. The second solver matched all site, period and subset means. Numerical checks used the same data. The supplementary sensitivity script checked 36 simulations including 495 and 990 nominal places.
- Use AGENTS.md for local commands and docs/V53-REVIEW.md for study reproduction. Verify portable package, history, privacy checks and digest receipts in the separate owner supplement. No network delivery or field observation is implied by local tests.

## CR-11 · Verification of 670922b

Use Node 24.24.0, Python 3.12.16 and Chromium. The commands in AGENTS.md passed 36 Python unit tests, npm run check with 28 pinned JSON files, 145 TypeScript tests, production build and 51 Playwright workflows. Offline structure and full-checkout Worker validation passed locally. Expanded V5.4 views fit the seven tested widths between 320 and 1440 pixels. These are browser emulations.

The missing-module and missing-control reproductions preceded implementation. Review found the first responsive check saw the calculator only. Corrected the test to open and check results and both expanded panels, then exercised the longer weekly form. Added all 60 combinations and highlighted the losses on large changes. See ui2.log and final.log. The alternate calculation matched 419/419 values and all scored intervals. A deliberately altered summary with refreshed file checksum was rejected in isolation. No actual hosted test, field review or confirmed street score.

## V5.5 · 29 December 2026

Checked f01fa39 with Node 24.24.0, Python 3.12.16 and headless Chromium. Full Python discovery 47 passed, npm run check passed with 32 input hashes, previous replays, 157 TypeScript tests, production build and 55 browser workflows. Local offline and Worker validators passed. The new workflows cover 40 site-period combinations, two views across eight widths, keyboard activation, changed readings, unresolved uncertainty, no form data export and local storage isolation. A disposable changed probability failed reconciliation.

Replayed from public caches using docs/V55-REVIEW.md. Exact fit and all three score files matched. The second implementation matched 7,031 pairs and 348 traces. Actual morning absence prevented issue. The later complete table allowed a 30 December reservoir research receipt. Early scoring was correctly refused. No real field forecast validation, remote CI or deployment proof.

## V5.6 · 29 December 2026 · 14:03–14:08 IST

Application at d9f2624, Node 24.24.0, CPython 3.12.16 and headless Chromium. Python unittest discovery (test_*.py) passed 53. npm run check passed 34 file identities and semantic checks, prior history and accuracy replays, 167 TypeScript tests, production build and 60 browser workflows. Both node scripts/validate-artifact.mjs --offline and the full checkout's default validator passed. HTML SHA-256 cc691131ac4e9c867c6d133029728cbed68e8df688e1e35ff1f55826bd6425a0. This verifies a local artifact only.

The additional 1419eae replay checked all 12,096 values and 24 resampled intervals. Changing one detection in an isolated copy failed the separate verifier. The second browser attempt corrected a Node JSON import problem with an actual UI-based two-day simulation. No real web traffic in the street review and no modification of its synthetic browser book. Eight viewport widths per view. Expanded methodology included. See V56-REVIEW and private supplement for reproduction, release identity and limitations. No actual street skill measured.

During the first portable rebuild at e64b16f, two older simulation tests exceeded five seconds when run concurrently. No numerical assertion failed. With two test workers the same cases finished in 2.16 and 1.76 seconds, and all 167 passed. The release limits Vitest to two workers. It retains every test and the original time limit. The application and historical scores are unchanged.

## CR-14 · 29 December 2026 IST

- Baseline f2a4f65, 82 commits. Prior HTML and evidence checksums verified before development. Protocol 7ac93de. Seven clock and model tests plus three receipt tests passed after initial missing-module failures. No eligible current 12 UTC public run. The issue refused with a non-zero exit, as intended. No record written.
- Historical freeze d7c7efe and 7387a99. score.log and reference.log matched 67 training, 53 A and 46 B. 36 JSON identities passed. Changing a probability in a temporary copy failed the semantic check. Both periods rejected. No retuning. No private readings.
- 13 new TypeScript tests initially passed after a missing module failure. A type error in a sparse dictionary was corrected. Five new Chromium checks passed. Review caught stale confirmation risks. Added invalidation and explicit missed shortage and closure metrics. The added metric test failed first, then all 14 and five browser workflows passed.
- Full application revision 6a7b25e, 18:41:54–18:45:46 IST. Node 24.24.0 and Python 3.12.16. `python3 -B -m unittest discover -s tests -p 'test_*.py' -v` passed 63 in 0.127 s. `npm run check` passed data integrity and historical replays, 181 tests across 13 files in 17.83 s, compilation, build and 65 local Chromium workflows in 2.9 minutes. Both offline and full-checkout artifact validation passed. Exit code 0. HTML SHA-256 a9ed67c16dc5e7e8f54f011c59c50d998a1882080df42e964afe9c53b6133ba6. Settings and token usage unavailable. Each count excludes repeated confirmations.
- Release records are external to avoid self-referential hashes. Consult release-check.log, release.json, clean.log, reproduce.log, bundle.log, privacy.log and SHA256SUMS in the private supplement. Screenshots are selected local runs. No live site, GitHub Actions, device or human test is implied.

## CR-15 · V5.8 · a8f8d5f · 29 December 2026 IST

Node 24.24.0, Python 3.12.16, NumPy 2.3.5 for the reference and Chromium 143.0.7499.0. Local full run from 23:35:37 to 23:40:47 IST. The UI and research code remain unchanged. The final packaging check adds source notice validation.

| Check | Result | Proof in private supplement |
|---|---|---|
| Python discovery, test_*.py | 70 passed | final.log |
| npm run check | 39 data identities, prior replay and locked gates, 190 tests across 14 files, build and 70 Chromium workflows passed | final.log |
| Offline and full checkout validations | Initial 2,696,651 bytes, valid default.fetch. See corrected package below | final.log. No remote test implied |
| Numerical and spatial audit | 196 unique primary dates scored. Separate computation matched confusion matrices, Brier errors, calibration counts and weekly intervals | score, reference and spatial logs. See totals-checked for the corrected rendering of missing Brier values |
| Survey traversal | 258 graphs, 29,254 matched endpoint comparisons | survey-reference.log and survey-check.cjs. Derived from one drawing |
| Regression and rejection | Initial import errors, ambiguous selector and miniature map preserved. Deliberately suppressed misses rejected. Five new browser workflows passed after corrections | red and green logs, tamper, ui1–3, map-size-before and screens |
| Public prospective request | Unavailable with HTTP error, abstained | receipt.log. No outcome label |

For the packaged revision use release.json, release-check.log, clean.log, reproduce.log, bundle.log, privacy.log and release-files.sha256. The clean retry of the same material checks reproducibility only. No hosted CI result or independent reviewer.

**Packaging correction.** The initial clean build found a stale source-credit template. clean-before-notice.log retains the failure. The added offline validator refused the old file and accepted the rebuilt 2,698,129-byte HTML with all five data credits. notice-diff.log confirms that the 1,478 additional bytes are exactly the new source notice text. No app behavior or test code changed. See stale-credits.log and notice-rebuild.log. The extracted package check includes a repeat of the five V5.8 workflows and the prior simulated forecast workflow on the final HTML.

## CR-16 · Public history reconciliation · 30 December 2026 IST

Verified reconstruction b40b4285a3f5232aa1d2f8ec9647aa11196eafaf from the original 804724d V5.8 bundle. The private original and two existing remote starter commits are retained. The one-to-one [history mapping](GIT-HISTORY.md) verifies the original dates, messages and source trees, excluding only historical hosting metadata. The existing source and product inputs did not change.

A fresh local package install and full regression ran from 00:10:56 to 00:17:43 IST. Node 24.24.0, Python 3.12.16, Chromium 143.0.7499.0. Results: 70 Python, 190 TypeScript, 70 browser tests passed, 39 pinned data identities verified, prior replay and accuracy gates passed. Offline validator verified all five data-credit notices. SHA-256 **8a360a7c482dd7ac2e0d7ef7d431078f9b3f412c1cd558799f542d6d3bb62ca6**, 2,698,129 bytes, byte-identical to saved V5.8. The final source-only documentation changes leave the tested application and data untouched. The [exact selected local output](check-runs/CR16-LOCAL.md) and [selected previous run output](check-runs/HISTORICAL-EXCERPTS.md) retain actual verified evidence; raw logs and transcripts are private.

Hosted CI must be checked against the exact published revision. See the GitHub Actions page for live status. No hosted success is claimed by these local results.

### Hosted CI runner compatibility correction

[First public push run 52590008465](https://github.com/APerumalRaj/GFG-Build-with-Codex/actions/runs/52590008465) on 31a07e26da1c1dd607a3f56ebb264b8fda093f07 completed with failure. Checkout, npm ci and Python tests passed. Browser dependency installation stopped before the remaining tests: “Cannot install dependencies for ubuntu26.04-x64 with Playwright 1.58.2!” The rolling ubuntu-latest runner had changed. Pin ubuntu-24.04, a supported runner for the locked Playwright release, rather than changing dependencies or skipping any checks. No application code or data changes. The failed run remains visible. The next push reruns the complete workflow; its conclusion must be separately verified.

## CR-17 · V5.9 paired intervention screen · 30 December 2026 IST

Protocol 4e5eea9 before implementation ea634ac. Initial targeted test failed for missing module; six passed after implementation. Initial TypeScript build failed on status inference and replay found a different-path-case error; explicitly typed status and renamed component. Targeted browser test passed and screenshot feedback improved wrapping of adverse outcomes before final build. Full Python discovery 70 passed. Full `CRISISROUTE_CHROMIUM=/tmp/chromium npm run check` ran on Node 24.24.0 and Chromium 143.0.7499.0: prior history/accuracy/data checks, 196 TS (15 files), production compile/build and 71 browser workflows passed. Offline validator passed five data credits, HTML 2,704,669 bytes, sha256 8545b5998f79b87d04f4cff3558b46e8cf9f1d512d81496c0e4d054a3133f80a. 337 software tests, none skipped in those suites. See [V59-RESULTS](../V59-RESULTS.md). Separate extracted implementation clean build matched exactly after online npm ci; offline-only install failed ENOTCACHED. Source data, core, original learning, forecast book/worker and CI workflow unchanged. This is software verification, not measured prediction or evacuation accuracy.

GitHub connector's write operation returned 403 Resource not accessible by integration. Authorized normal Git push requires usable authentication. Prior V5.8 hosted CI is run 52590244053; V5.9 hosted results must be checked for exact final SHA separately. Private raw test logs, screenshots and synchronization record remain outside Git.

## CR-17 remote completion · 30 December 2026

The earlier authentication blocker was resolved. An ordinary push advanced main from 2c06b89 to d7067ffcbdf736002036d569a2828cfcb34dfab3. Git readback confirmed the exact revision with 105 reachable commits. [Actions 52664669070](https://github.com/APerumalRaj/GFG-Build-with-Codex/actions/runs/52664669070) ran from 02:40:05 to 02:43:16 UTC and succeeded. The downloaded offline artifact matched the original V5.9 HTML byte for byte and the published SHA-256 above.

## CR-18 · V6.0 comparison · 30 December 2026

Protocol 54b67c1. Implementation 6be3af2. Node 24.24.0, Python 3.12.16, Chromium 143.0.7499.0.

| Check | Observed result and response |
|---|---|
| Targeted Vitest on prospective60 and local56 | First run failed on missing module. A privacy assertion then incorrectly included the review timestamp in its ban on observation dates. Assert its precise value separately. Add a complete episode with within-event training. 17/17 passed. |
| Browser fixture loading | Playwright could not load JSON imported by the simulator in the Node test process. Bundle the synthetic fixture using the existing esbuild dependency. All three new workflows executed. |
| Narrow display | First full browser pass had 73 passes and one failure. Transposition alone left a 297 px table in a 271 px container. Fixed layout reduced the overflow but inherited nowrap still affected cells. Set wrapping on individual cells and test both table containers and cells. Final focused run passed 3/3 including 320, 390 and 1280 px. |
| Original forecasts and controls | Synthetic withdrawals, altered issues, proxies, missing dates, repeated evidence, contamination, unequal groups, intervals, calendar validation and export reset covered. No verified operational data used. |
| Numerical replays | Run the esbuild and Node commands from [V60-RESULTS](../V60-RESULTS.md) and [V59-RESULTS](../V59-RESULTS.md). All reference arithmetic passed and V5.9 replay output was byte-identical to the retained study. |
| Clean install | Extracted git archive of 6be3af2 and ran npm ci --no-audit --no-fund --prefer-offline, npm run build, node scripts/validate-artifact.mjs --offline and cmp. Clean and working HTML were identical. Five credit inputs verified. |
| Immutable offline identity | 2,722,313 bytes, SHA-256 `065b253b7cd2c02bd8e7e1448c3ed58b6808dda0daf3b1ff07eb81aea79c80a8`. |

A separate synthetic capacity test reversed 120 daily files and covered 960 checkpoint-days. All 960 matched with 4 to 16 hours of lead, and the parser rejected a 121st day. The inputs stayed unchanged. Its initial export assertion repeated the timestamp error. The corrected check verified the exact review time separately and found no synthetic dates or evidence identifiers elsewhere. This additional test is outside the suite count. Its private harness and logs are retained in the supplement. It measures capacity only.

Final local regression, 30 December 2026, 08:50:47–08:57:17 IST. The implementation tree matched 6be3af2. The following sequence passed after the mobile correction.

~~~sh
python3 -B -m unittest discover -s tests -p 'test_*.py' -v
CRISISROUTE_CHROMIUM=/tmp/chromium npm run check
node scripts/validate-artifact.mjs --offline
~~~

70 Python tests, 203 Vitest tests in 16 files and 74 headless browser workflows passed. The sequence also verified 39 data inputs, rebuilt the HTML, checked its identity and verified the credits. These are software results. No field performance or independent review is inferred. The final GitHub receipt belongs with the release supplement and the workflow run for the pushed revision.

## CR-19 · V6.1 stabilization · 30 December 2026 IST

[Preflight](../V61-PROTOCOL.md) at 5543da0. [Product and regression changes](https://github.com/APerumalRaj/GFG-Build-with-Codex/commit/384460ea08d1706ddd67c1041882b1c9240f7fd2) tested on Node 24.24.0, Python 3.12.16 and headless Chromium 143.0.7499.0. Full local run from 2026-12-30T17:58:31+05:30 through 2026-12-30T18:05:16+05:30. [Results and commands](../V61-RESULTS.md).

| Check | Result | Interpretation |
|---|---|---|
| V6.0 reproduction with new tests | Vitest 6 failed and phone browser test failed, both exit 1 | Training used 8 instead of 6. All 8 later probabilities differed. Table exceeded 320 px viewport container by 467 px |
| First focused run | 63 passed, 1 failed, exit 1 | Correction control placed the observation at its original time. Aligned its receipt with the correction |
| Targeted rerun | 6 unit and 2 browser checks passed, exit 0 | Additional all-pairs test included in full run |
| Python discovery | 70 passed, exit 0 | Existing archive, input and evaluation tests |
| npm run check | 39 data files verified, historical and accuracy locks passed, 210 Vitest and 76 Playwright passed, exit 0 | Browser duration 5.2m. 356 software tests across Python, Vitest and Playwright combined |
| Separate reference replay | 200 synthetic histories at 3,600 cutoffs, exit 0 | Counts, score denominators and eligible observations agreed. No mutations |
| Clean build and offline validator | npm ci, npm run build and offline validator passed. Replays 59 and 60 byte-identical to previous logs | HTML 2,724,337 bytes, SHA-256 `48a8e26e4d3dfdb9fdd5fbf5cea9c0739c2b40f126c8abccf442d4dd71ac3956` |
| Packaged browser smoke | 4 passed, exit 0, with CRISISROUTE_HTML pointed at the standalone file | Stress export, validation, correction and field table. These repeat suite checks |
| Public scope | Initial pattern flagged a localStorage name. Reviewed the literal, clarified variable name and scanned again | Keep private records and owner configuration separate |

The prior V6.0 [hosted run](https://github.com/APerumalRaj/GFG-Build-with-Codex/actions/runs/52700095198) succeeded on c909500. For the final V6.1 revision use the matching [push run](https://github.com/APerumalRaj/GFG-Build-with-Codex/actions/workflows/ci.yml) and post-push receipt. Developer model and effort unavailable. No field validation or deployment claimed.

## CR-20 · 31 December 2026 IST · V6.1 release verification

- Baseline from a verified remote fetch was c909500. Local 84d679e includes three V6.1 commits. No changes to model, runtime, data, production dependencies or workflow. The preflight could read the public branch. An unauthenticated Git push rehearsal failed and the connected app denied a source write. Consult the separate post-commit receipt before claiming remote verification.
- Before the guide change, `node_modules/.bin/playwright test tests/release61.spec.ts` failed once against the missing current worksheet key. The exported values were correct. After separating the current demonstration from the historical study, the same command passed once in 8.2 seconds on Chromium 143. This is a repeat of the browser case included in the full suite.
- The [one-day reservoir comparison](../V61-CLOSURE.md) reproduced the original receipt without a training change. A second download matched the target measurements. A separate parser reproduced the four flags and both losses. No positive case occurred. No original pages are distributed.
- Full release gate: clean dependency install, Python discovery, `npm run check`, offline validator, arithmetic replays 59, 60 and 61, six dependency notices, release fingerprint and packaged walkthrough. Keep the exact exit codes, revision, runtime, browser counts and digest in the separate release receipt to avoid a self-referencing commit. No score increase is inferred.

## CR-21 · Closure checks · 31 December 2026 IST

The former process had a manual checklist but no executable version comparison. The pre-change command failed with a missing script. The new test file failed before the shared comparator existed. After implementation, ten decision tests passed via npm run verify:closure, including wrong SHA, wrong digest, rejected attempts, timing, skipped prerequisites and cascade cases. A deliberately overridden HTML path failed the full command before the product suite, as required.

The extended release browser check initially failed to load a JSON module. Reading the file with the existing file API fixed test discovery. The targeted browser case and TypeScript compilation then passed. Full reruns include that same browser case. See the [execution protocol](../V61-VERSIONS.md) and separate receipt for final SHA, suite counts, times, artifact match, remote and CI status. No private progress accompanies this source.

## CR-22 · 31 December 2026 IST

The [V6.2 results](../V62-RESULTS.md) document the initial missing module, compiler correction, failed duplicate picker check, successful reruns, clean checkout at 6637e94, unchanged V6.1 digest, separate field companion and outstanding scientific evidence. The [field tests](../../tests/cycle62.test.ts) and [browser tests](../../tests/field62.spec.ts) run through npm run check. The run proves local software behavior. No new field outcome or hosted acceptance is claimed.

## CR-23 · 1 January 2027 IST

Original tests failed on missing Python and simulation modules, then passed. The primary experiment was unscorable. The later 12:00 study retained a hold. The zero diagnostic test reproduced a missing export field before repair. Eight Python checks and two focused browser workflows passed after the change. Eight simulation checks cover conservation, discarded corrupt states, parameter isolation, ties and five rain profiles. The earlier build fingerprints remain acceptance criteria. Full results belong to the corresponding clean run and hosted receipts. See [V6.3 results](../V63-RESULTS.md) for exact scope, commands and data limitations.

## CR-24 · 1 January 2027 IST

Missing generator, scoring module and offline page each caused an initial failure. The first three browser workflows passed. A subsequent review exposed two defects. The demonstration record incorrectly indicated participant consent, and the browser accepted a malformed signed number. Both new assertions failed before the correction. After the correction, 8 focused unit checks and 4 browser workflows passed. The independent exercise script executed all four orders in practice, verified both tables of counts and local effects, and confirmed that four demonstration files yielded zero eligible entries. No evidence of human performance was collected. See [the verification record](../V64-RESULTS.md) and retain the actual GitHub receipt separately.
