# CR-12 · Review record

## First evaluation

The frozen protocol 530d561 and model bc7e0b0 precede the score. Retire the four reservoir windows. No reclassification or deletion. The 0.21 rule improved probability loss over calendar frequency but both intervals versus the no-rain model cross zero. The five-to-one cost was higher than repeat in both archive tests (249 vs 216 and 309 vs 263). Both screens failed. In selected storm windows, only 1 of 4 and 2 of 5 first events were caught. The two largest missed storm changes were both at Puzhal. Never translate these results into a road closure.

## Investigation

The two largest archive misses, +566 and +476 MCFT at Chembarambakkam, sit next to sharp reversals. Check adjacent records and publisher independently. A possible reporting issue is a finding to preserve, not permission to discard test cases. Even the direct height comparison has a false-flag cost. No forecast book changes or operational activation.

Six dated board records (5–7 February 2014 and 7–9 June 2020) agree with the two sharp reversals at Chembarambakkam in the archive, including the corresponding vertical movements on the board pages. This checks transcription only. Cause, measurement quality and water transfers are unresolved. Kept both cases.

## Second evaluation

Protocol 4861371, implementation 7b58fc5. Both selected periods failed. In November 2021 the follow-up combined rule caught 2/9 onsets, tied the probability model and produced one extra false flag. The flow check removed two false flags relative to the identical rule without that check. On one site-day a flow pair was missing. November 2022 had only three onsets and the rule missed all of them. The original fit caught two. Preserve the negative result. Neither change is eligible to guide real decisions.

## Third evaluation

Protocol 7326b03 and implementation fb9a998. Retire both periods. Nine negative ECMWF hourly inputs (−0.03 mm) exclude the 18 November, 11 December and 14 December targets in 2026. Retain 47 complete days and all 188 matched site-days. Max ensemble mean total was 15.86 mm. There were no 25 mm forecast triggers. The weather rule exactly tied the room-only variant. There were three increases, all first rises, and no detections. There were 13 false flags. Data do not support any claim of added predictive skill. The system can display the misses without training on them. Do not lower the cutoff on these dates.

The board page labelled 29 December 2026 showed “No Results Found” at first inspection. No older record may substitute as today’s input. No private service or forecast book access.

## Reproducibility and independent arithmetic

Run from a source checkout on Python 3.12.16 with an empty, private working directory outside the checkout. The review used NumPy 2.3.5 and scikit-learn 1.8.0 in an existing environment. Only fitting and the first study’s interval resampling require the numerical packages. The offline app, unit tests, second implementation and stored figures require no downloads. The optional download mode contacts the public providers, obey their terms and rate limits. It verifies cached inputs without replacing them. A changed measurement, schema or archive must stop the replay.

~~~sh
work=$(mktemp -d)
raw="$work/raw"
export OPENBLAS_NUM_THREADS=1
python3 -B -m scripts.inputs55 "$raw" --fetch
python3 -B scripts/rapid55.py fit "$raw" "$work/fit.json"
cmp "$work/fit.json" data/flow/rapidFit55.json
python3 -B scripts/rapid55.py score "$raw" "$work/score.json"
cmp "$work/score.json" data/flow/rapidTest55.json
python3 -B -m scripts.november55 "$raw" "$work/second.json"
cmp "$work/second.json" data/flow/novemberTest55.json
python3 -B -m scripts.forecast55 "$raw" "$work/third.json"
cmp "$work/third.json" data/flow/forecastTest55.json
python3 -B scripts/reference55.py "$raw"
~~~

Use an existing private raw directory and omit `--fetch` to reproduce this session’s local verification. The versioned ZIP is hashed byte-for-byte. Daily tables are pinned by selected parsed fields so dynamic page decoration can change. The forecast hash excludes only the response generation timer. The public services may change or restrict retrieval. The development session obtained the sources separately, then verified the downloader's cached mode. The full network download command was not run again. Numeric libraries or hardware may change last digits. Record a mismatch for review and keep the originals.

An independent code path in scripts/reference55.py uses another HTML parser, CSV column access, a different day grouping of forecast hours, decimal events and separate model arithmetic. It reproduced 7,031 matched rows, all 348 retained trace decisions, the four site and aggregate counts of hits, misses, false flags and the Brier scores within 1e−12. It uses the same fitted parameters and is not independent field validation. The first model, bootstrap intervals and three score files were also reproduced byte for byte by the original pipeline. In a disposable copy, a changed October probability failed the offline consistency check even without the input manifest.

## Single future check

The scientific receipt tool is deliberately separate from the Velachery service. It reads only local, dated public reports. It does not schedule a job, submit a forecast or write to a shared book. Save current CMWSSB HTML pages as YYYY-MM-DD.html in a private separate folder for today and the three preceding IST dates. Resolve each through https://cmwssb.tn.gov.in/lake-level?date=DD-MM-YYYY with the actual date. A header alone does not count. Use a new file and retain the printed SHA-256 separately with a trusted timestamp. The local clock and hash alone cannot authenticate an issue date.

~~~sh
python3 -B -m scripts.checkpoint55 issue "$raw" "$work/one-receipt.json"
~~~

Only after the target day ends, add its exact dated report. Use the original digest in place of SHA256_FROM_ISSUE and the unmodified private inputs.

~~~sh
python3 -B -m scripts.checkpoint55 settle "$raw" "$work/one-result.json" "$work/one-receipt.json" SHA256_FROM_ISSUE
~~~

A missing current page prevents issue. A changed prior page, premature comparison or changed receipt prevents scoring. Keep missing target observations unknown. The one-off receipt tests only the original rain-plus-storage model against yesterday. No completed real future pair is claimed. The software timing, synthetic-source and integrity checks are distinct from evidence of prediction performance.

## Later source availability

The morning abstention stands. The workspace resumed later on the same day. The exact public 29 December URL now returned all four reservoirs, so the existing issue command was run with 26–29 December inputs. Four research probabilities were recorded once for 30 December at 13:13:03 IST. The original receipt is kept only in the private supplement. Early settlement rebuilt the prediction using those four dates, matched the retained fingerprint and correctly declined to score until after the target date. Never rerun issue to replace this receipt. Compare from 31 December IST when observations are available. This was a manual check on the developer system and no scheduler or field validation is implied.
