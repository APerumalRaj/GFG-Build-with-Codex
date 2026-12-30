# Private forecast book

**Fictional exercise only. Do not use for emergency navigation.**

One owner-private site stores a single JSON file in its server-side bucket. Writes use conditional entity tags. If two requests compete, re-read before retrying. There are no visitor identifiers or field notes in this file. The local HTML uses device storage only and makes no background updates. Do not expose this service publicly without adding separate authorization and reviewing the data terms.

## Daily procedure

Call the private site's POST /api/tick with X-Flow set to 1 and an empty JSON object. Only use supported service access for the same private site or a signed-in owner session. GET /api/log should contain one issue for the next local calendar day in Asia/Kolkata. The first successful write wins. Inspect issues in the response even when the HTTP status is 200. Retry a transient failure once, verify again and flag anything still missing. Never backfill a forecast for a day that has started. For dates in the previous week, the same action tries to append completed 24-hour best-match rainfall sums if available.

Source requests are fixed in src/flow/learn.ts. If the server cannot reach the provider, an unattended service can relay the unaltered fixed-source JSON in future and past fields with X-Weather-Source set to open-meteo. Browser-origin writes cannot use that path. Do not supply synthetic inputs or records from another place. Do not relay access credentials to weather providers. No service task submits field reports, sends alerts or republishes code.

A later weather estimate is diagnostic only. Ground truth is entered by the owner after the local day ends, via Forecast log. Keep missing observations unknown. Area -1 means a verified day total at CHNZ13SRG03, used for scoring only. Other rows are 0 dry with all-day evidence or 1 documented waterlogging at that checkpoint. One result per day and target. The screen requires confirmation, source class and a private opaque evidence ID. The prototype cannot authenticate the underlying source. Use Amend outcome to correct or withdraw an earlier result with a reason and new evidence ID. Withdrawal makes the target unknown. The original and all corrections remain in the export. Correcting a wrong target does not create a label for another target; record that separately only if independently supported. Export the log separately and retain the original evidence privately.

## Learning contract

An issue records 96 paired hours, a retrieval time, a version, a rain score and eight checkpoint estimates from the default simulation with the local blockage set to zero. The learner sees first-day hourly peak excess at each checkpoint, local share ever flagged, first-day rain, preceding rainfall and inter-model disagreement. Version 1 starts from assumed logistic weights. For each new issue, use the latest effective confirmed field result as of its issue timestamp, replay once per target in effective receipt order with regularisation and a decreasing step. Same-time or later observations are excluded. Score existing records against the prediction saved before observation using current effective outcomes; corrections or withdrawals can revise score reports. Export logs to retain snapshots of each evaluation. The model cannot rewrite previous issues. A pending outcome is never considered a confirmed dry day.

Records on the hosted site and on a device do not synchronise. Local clock and storage can be altered. The hosted clock and conditional writes improve integrity, but this is not a signed evidence service. Review access, retention and storage sizing before extending to other owners or cities.

## V5 compatibility

V5 is a manual experiment. Issuing and replaying a saved day uses V4.1 with zero imposed local blockage. Changing the model after replay reruns the exercise only. No dataset migration, field label or scoring revision is authorized by switching modes. Offline storage belongs to the local browser and is independent of the owner-private site.

## V6.1 · Source identifiers and corrections

Use one opaque ID per independent book entry. Reserve each ID across the entire log, including gauge results, originals, amendments and withdrawals. Capitalization makes no difference. The forecast book keeps older records with missing or repeated IDs readable. Their current values stay unknown for learning and scoring. A fresh correction can restore its own target when genuinely supported. A withdrawn reference remains reserved. Never relabel an old report to bypass a duplicate warning.

Training uses only evidence received strictly before the issue. Review includes evidence through its review time. New information can revise the current score report without changing any saved probability. A historical forecast that fails strict reproduction stays out of the corroborated comparison. Independent report sheets impose additional checks and never become training data. See [V6.1 results](V61-RESULTS.md).
