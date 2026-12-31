# V6.2 · Follow a forecast to its outcome

Research only. Do not travel to observe a flood. Use existing records from consenting, authorized sources. Never use this page to route people, classify an area as safe or issue instructions.

The simulator and dated book stay at V6.1. The companion reads the original log export in memory and never updates the book. After npm ci, use npm run build. Open dist/index.html for the simulator and dist/field62.html for the evidence review. No account or service credentials are needed. The package version identifies the frozen simulator. The field companion is separately marked V6.2.

## Rehearse with no private files

Choose **Try example**, then **Compare example**. On 4 January in the synthetic fixture one checkpoint has an independent match. Seven are unknown. The rainfall estimate cannot fill them. Choose 5 January to see a missing forecast. Return to 2 January to see a complete example. The example is isolated and its summaries are marked synthetic.

## Before the target day

1. Use the existing Forecast log → Export log. Keep exports on your private device. Open the most recent JSON using **Open forecast log**. Verify the device clock. All dates are in IST. The inventory begins with the earliest saved issue. Earlier coverage is unknown.
2. Select tomorrow. Both rainfall traces must be present and the saved issue must reproduce under the original cutoff. Verify the scheduled run separately against its execution record. A matching hour alone is insufficient.
3. Register a different anonymous marker code for each of the eight fixed observation locations. Keep the mapping private. Obtain permission and document independence before collecting data. Prepare and download the original receipt and blank marker sheet before midnight. Keep the original receipt in a separate timestamped archive. No retrospective registration. The local digest detects mismatches but a person with access could recreate a file.
4. Give only the blank sheet to an authorized reviewer who has not seen predicted probabilities or book outcomes. Do not disclose personal details. No request to contact anyone is automated.

## After the full IST day

Obtain an updated log exported after the day ended. Authorized outcomes in that book and the independent reviewer’s reports must refer to distinct evidence. Never transcribe the same observation into both. Keep missing records unknown. Use the V5.3 CSV with these rules.

| Column | Entry |
|---|---|
| day, checkpoint, name, issue_ms, marker, notice | Preserve the identifiers from the downloaded sheet |
| time_ist | Observation time in HH:MM, 24-hour IST |
| source, ref, verified | field or official, unique anonymous reference of 3–48 characters, yes |
| status, coverage, depth_cm | wet requires positive measured depth, dry requires measured zero and day coverage. Use spot or day. Omit unobserved rows. |
| road | unknown unless documented as open, restricted or closed |
| Remaining fields | Leave blank unless verified and supported by the original field format. Never include contact details. |

Select the completed date, upload the original receipt and independent sheet locally, then confirm the provenance and consent check. A score requires a consistent date, matching saved issue, registered markers and agreeing independent evidence. Corrections and withdrawals are applied at the review cutoff. Keep the book, sheet and receipt private. Check the aggregate summary before sharing. Reload the book for every new snapshot. A changed input invalidates the prior on-screen result.

Compare misses and Brier loss on identical pairs. Zero matched rows means no score. A small or partially observed day cannot establish predictive performance. A single-day review cannot check cross-sheet reference reuse on other days. Use the existing prospective episode evaluation separately for cross-day consistency, coverage, contamination and promotion holds. No predictions or operational actions change here.
