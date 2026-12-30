# CR-17 · V5.9 · Paired intervention robustness

## Preflight and decision (30 December 2026 IST)
Verified clean main at 2c06b890e28b007cd1e9f50508145264dc174e99, same as remote. V5.8 held every rainfall candidate; 8/14 versus 10/14 detected at Tharamani, both missed two of three high reports. No new independent street labels or calibrated hydraulic parameters are available. Do not reuse consumed periods or change thresholds to win. The V5.8 public CI result and artifact match are recorded in CR-16. Existing internal score 78/100; no official score. A new experiment on unvalidated weather labels is a lower priority than robust, explicit decision comparison. Actual developer selector, effort and scoped usage unavailable; high-capability reasoning appropriate for safety and engineering validation; no switch claimed.

## Scope
Preserve the existing one-factor sensitivity, normal scenario, forecast book and all model studies. Add a lazy offline panel comparing three alternatives at the same selected hour, target area and snapshot:
1. Current intervention controls.
2. Local drain clearance (block=0), keep current pumping.
3. Clearance plus at least 500 L/s pumping (never reduce current pump).

Compare under four predeclared hypothetical input variants, independent of historical outcomes:
- Current: exact selected snapshot.
- Lower rain: 0.8 times current scale, all other inputs fixed.
- Higher rain: 1.2 times current scale, all other inputs fixed.
- Compound stress: 1.2 times current scale, local blockage at least 90%, outlet availability at most 15%, capacity floor(50% of each current centre). Intervention can remove the assumed blockage; not the outlet or capacity constraints.

Use the selected rainfall shape and drainage mode even when derived from feed/replay; no new source, model training, weather request or private record. Preserve overrides and manual exclusions in every paired case. No probability or confidence interval; simultaneous stress is deliberately not a likely prediction.

Record gap, excluded segments, stranded commuting trips, projected exposure and per-area exposure and unmatched requests. Compare each candidate with the current-action baseline within each case, not across different weather. A candidate is a non-worsening screened option only if all six criteria (gap, excluded roads, stranded trips, district exposure, each area's exposure, each area's gap) never increase, and at least one of the reported outcomes strictly improves in at least one case. Use full precision (integer gap/counts, 1e-7 tolerance for floating exposure); no rounding in comparison. Failed criteria and paired differences are visible. No ranking or recommendation by worst gap alone; ties/no benefit/any deterioration are explicitly not supported. The screen cannot prove safe or effective action, costs, availability or actual capacity.

Acceptance: deterministic input construction, baseline identity and immutable input arrays, dry/no-benefit case, trade-off and local displacement rejection, actual multi-storm run (different synthetic input settings, no historical accuracy claims), paired export consistent with display and exact selected inputs, no page overflow on phone, no changes to underlying simulator or forecast/decision rules. Regression full Python/TypeScript/browser + reproducible offline artifact and CI if authorized. Compare independently by reconstructing options and checking metrics; no user-trial claim. Public safe release only; do not alter owner site, issue receipts, submit or publish private material.
