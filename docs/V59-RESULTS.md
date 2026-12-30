# CrisisRoute V5.9 — paired intervention stress test

30 December 2026 IST · CR-17 · Rehearsal only. Never use to navigate an emergency.

## Motivation and decision
The V5.8 rolling rain adjustment failed each held-out period and missed more qualifying events than the frozen comparator. New dates without independently verified clock, wet and dry labels cannot demonstrate street accuracy. Stop fitting to consumed windows. Reduce decision fragility instead: the earlier one-factor sensitivity kept all other assumptions fixed, and the intervention card assumed one selected snapshot. V5.9 compares the same controls under simultaneous stress and explicitly exposes local deterioration.

## Measured simulation findings
Protocol committed locally before implementation as 4e5eea9. All cases below are different synthetic exercises, not historical events, real affected residents or independent model accuracy observations. Each row compares current / clear / clear plus ≥500 L/s, at the same hour and same underlying rainfall and capacity. No new meteorological or field data were used.

| Exercise | Hour | Selected assumptions | 80% rain | 120% rain | Compound stress |
|---|---:|---|---|---|---|
| Default 120 mm | 3 | 2846 / 2752 / 2372 | 395 / 363 / 212 | 5363 / 5315 / 4956 | 6961 / 7152 / 6802 |
| 80 mm, extended network | 7 | 4387 / 4244 / 4158 | 2502 / 2335 / 2031 | 5772 / 6013 / 5983 | 7115 / 7360 / 7232 |
| 180 mm, restricted sites | 6 | 12813 / 12737 / 12737 | 11093 / 11064 / 11039 | 14415 / 14400 / 14400 | 14519 / 14501 / 14485 |
| Dry comparator | 3 | 0 / 0 / 0 | 0 / 0 / 0 | 0 / 0 / 0 | 0 / 0 / 0 |

Unmatched shelter requests (not people actually evacuated). Run `npx esbuild scripts/replay59.ts --bundle --platform=node --outfile=verification/replay59.cjs` and `node verification/replay59.cjs`. The full output includes exposure, exclusion and stranded-trip counts and named adverse outcomes. All six wet-exercise candidate screens were trade-offs; both dry-exercise candidates showed no benefit. Even when the default combined alternative reduces the district gap by 474 at selected inputs, Baby Nagar unmatched, AGS Colony exposure and AGS Colony unmatched worsen. In compound stress, clearing increases district gap by 191 and multiple local outcomes worsen; the combined option reduces district gap by 159 but stranded trips and AGS Colony unmatched worsen. Thus lower district total alone is not sufficient.

The screen neither estimates a probability nor chooses a real-world action. Unmodeled constraints include physical pump reach and discharge, crew and fuel availability, actual drainage links, shelter access/staffing, survey-confirmed street condition, intervention timing and official authority. The panel preserves user closures and reports in every pairing; those are exercise inputs, not independently verified observations. No changes to rainfall learning, routing rules, water solver, prior studies or the owner forecast book.

## Testing and review
Six targeted tests: input immutability/controls, displacement rejection, tie and adverse-case checks, invalid metric rejection, independent matched calculation from core for all twelve alternative results, dry/no-benefit and invalid hour. Initial missing module failed as expected. First build found TypeScript status widening; independent replay found a case-sensitive filename collision. Fixed with explicit union type and distinct component filename. Targeted mobile/desktop browser test passed, verified all 12 rows against JSON export and withheld stale results after hour change. Screenshot review found the adverse-outcome column overly wide; constrained wrapping before the full browser run. No real planner trial or physical-device evaluation.

## Reproducibility
A source-only archive of implementation ea634ac was extracted into a separate directory without previous dependencies. An offline-only npm installation failed because a package tarball was not cached. A normal npm ci completed; the clean build passed the offline artifact validator (five credited inputs) and was byte-identical to the working build. Exact HTML size 2,704,669 bytes, SHA-256 `8545b5998f79b87d04f4cff3558b46e8cf9f1d512d81496c0e4d054a3133f80a`. Previous V5.8 rollback is 2c06b890e28b007cd1e9f50508145264dc174e99 (offline hash 8a360a7c482dd7ac2e0d7ef7d431078f9b3f412c1cd558799f542d6d3bb62ca6).

Full regression: 70 Python, 196 TypeScript and 71 Chromium workflows (337 total). Prior data, historical replay and accuracy gates passed. Offline validator and clean byte comparison passed. No test count is a measure of predictive success.
