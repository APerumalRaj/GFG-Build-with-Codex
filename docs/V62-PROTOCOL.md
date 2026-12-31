# CR-22 · V6.2 field evidence protocol

31 December 2026 IST · Before implementation · Velachery, eight existing checkpoints. Local parent 27b250f. V6.1 remains the release candidate. Its 7/16 preparation checks and nine open decisions stay separate. No new performance score or model promotion. See [the existing protocol](V60-PROTOCOL.md) for episode-level inference.

## Decision

Can a reviewer tell whether a paired issue was recorded before the target day, survived readback and has enough independent evidence to compare the issued and fixed probabilities? A lone estimate cannot answer that question. Keep the official book read-only. Add a companion offline page built with the same issue, eligibility and corroboration code. Preserve the original application and release gates. Avoid publishing new services, personal data or owner reports.

## Locked rules and expected checks

1. Scheduled target is 18:00 IST on the preceding day. Record actual issue time and lead. Match scheduled execution separately against recorded start and end timestamps. Never infer automation from a clock match. A paired issue requires both 96-hour arrays, the correct IST date and exact identity of the saved inputs. Reject duplicate days. Recompute weights, probabilities, counts, exposure and gauge before accepting a snapshot.
2. Before midnight IST record an offline receipt for tomorrow, including a SHA-256 digest of the issue, review scope and capture time. Preserve the original separately. Compare with a later export, reject mismatched or late receipts. Local times and hashes detect changes but cannot authenticate an observer, clock or scheduler. No retrospective receipt creation. Prior issues without receipts can be inspected only.
3. Keep a complete day-by-day inventory, including gaps. Separate later rainfall estimates, gauge totals and checkpoint observations. No report, missing forecast, unfinished day, disputed source, withdrawal or unconfirmed outcome means unknown. Never backfill or count a missing day as dry.
4. For a completed day require consent and independent review attestation, active unique evidence and a distinct agreeing CSV on the original markers. Hold reused references regardless of case and require full-day measured zero for dry, positive depth for wet. Honor amendments through review. Use no later labels when replaying the original issue.
5. Compare identical matched rows with fixed and issued probabilities, Brier loss and misses at 0.50. Report the denominator over eight. No score with zero matches. Partial coverage is descriptive. Never authorize routing, training or field activity from these results. No risk or accuracy change is assumed.
6. Test with isolated synthetic records, changed and stale inputs, mismatches, missing dates, amendments, field gaps and offline browser exports. Validate a real cycle only if supported by separate run and readback evidence. Otherwise record what remains open privately. Keep any raw export or screenshot out of Git. Recheck V6.1 identity after the build.

## Developer settings

The owner supplied a screenshot showing 6.3 Astra and Extra High beside the V6.2 draft. That level of scrutiny suits the two timing cutoffs and the risk of counting a false confirmation. The actual execution configuration, switch rationale and usage are unavailable. No historical backfill. A private comparison of 308 selected reply records found three model labels and no explicit effort values. Eight label transitions do not prove manual selection. No transcript or account export belongs in this repository.

The receipt also binds eight distinct, anonymous marker codes in checkpoint order before outcomes. A moved marker stays unknown. This guards against silently changing the observation location after seeing conditions. The reviewer must verify the mapping privately.
