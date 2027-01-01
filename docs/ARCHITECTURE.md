# Architecture and trust boundaries

The existing React/TypeScript Vite project bundles a self-contained offline HTML. Older drills remain available by hash. The separately deployed private Sites Worker uses an R2-backed forecast book. Its deployed revision must be checked separately from the offline build. There is no runtime LLM dependency.

~~~mermaid
flowchart TD
  A["Attributed map and terrain"] --> B["Physical scenario engine"]
  C["Assumed rain or frozen paired feed"] --> B
  B --> D["Exposure and excluded road segments"]
  D --> E["Capacity-aware allocation"]
  E --> F["Review map and draft briefing"]
  C --> G["Owner-private forecast book"]
  H["Matured owner attestation"] --> G
  G --> J["Shadow model scoring"]
~~~

No arrow connects shadow model outputs to allocation or dispatch. A proposed intervention reruns the same assumptions with different controls. The fixed label reference identifies privately retained source material. No language model, external notification or automated decision receives personal records.

## Forecast storage
Owner-only platform access is the service boundary. The server validates persisted structure, unique date and original day/area keys, ordered amendment references, timestamp maturity, finite bounded values and forecast shape. New labels require a class and opaque ID. Old labels without a reference remain explicitly labelled legacy attestations. The conditional bucket write rejects a concurrent update. Weather response is allowed through the documented private service relay only; reject a request that crosses local midnight before persisting. Timestamp acquisition represents receipt or relay, not original model-vintage metadata. A corrupt book returns 503 without modification. Device-local book validates independently and checks changed storage before replacing. Browser localStorage is not signed or a transactional cross-device database.

## Failure and rollback
- Missing, invalid, stale or incomplete feeds leave the existing issue intact. No auto-backfill. Review the private daily task outcome and retry under the same authorized scope.
- A malformed book must be investigated against a private export or bucket history. Do not reset, overwrite or invent missing rows. This service has no verified third-party record identity. New attested amendments require a distinct opaque reference, one of three bounded reasons and a later timestamp. Withdrawal is unknown, not dry. Originals and corrections are append-only through the API; earlier saved predictions are unchanged. For status or integrity problems with the underlying storage itself, investigate privately rather than applying an observation correction.
- If UI regresses, use the archived V4/V4.1 offline file. Revert source changes via a new commit, rebuild and verify; restore the prior saved private deployment only with authorization. Keep the forecast book and its privacy boundary. A public judging artifact must be the offline/runnable release or a separate reviewed demo with shared private writes disabled.

## V5 drain routing

The scenario layer now accepts survey, extended or legacy mode. The first two compile source IDs in src/flow/drainage.ts into an acyclic directed graph. Snapshot totals keep surface and drain storage together while exposure uses surface excess alone. Each quarter-hour surface step feeds fifteen implicit reach updates. Junctions are separate from grid cells. Unknown ends and overflow return to surface on the next surface step. Only marked outfalls release conduit water. Background loss and pumping stay separate. See V5-RESULTS.md for assumptions, controls and missing physics.

DrainPanel and Atlas share the selected setup. A comparison uses the same hour, map edits, weather and demand for each mode. Segment disagreements use the same edge index across scenarios, with grouping by display name only after counting. The selection changes no stored predictions. The single forecastSetup function fixes the older rule for issue and replay. Keep future prospective models under a separate identity and migration plan.

## V5.1 · Offline decision review

scripts/history51.py prepares reduced 2026 airport windows, six archived model runs and four station summaries. src/flow/feedback.ts fits and scores the two research experiments from separate periods in memory. src/flow/decision.ts constructs the grid, applies the independent trip rule, then checks the reported action and local evidence. scripts/replay51.ts recomputes the grid and fails on any mismatch with data/flow/decisions51.json. Only deliberate preparation uses its --prepare flag. The saved grid avoids 40 hydraulic simulations on phone startup. Review.tsx opens a single matching drill in Flow.tsx. Dated input, stress and a forecast-book issue are separate cases. The input parser rejects mixing an archived run with a book forecast. The later evidence warning is presentation metadata and never changes rainfall or the model choice.

No forecasting endpoints, authentication, access controls, book keys or hydraulic equations changed. The classroom review has no public alert or automated dispatch path. To roll back use the retained V5 offline candidate at c3ddc38. No server migration applies.

## CR-09 · Offline evidence flow

The two Python loaders verify archive bytes and prepare a fit. Separate score runs check the fit against the frozen input manifest. The map verifier rebuilds three inspection lists from the existing pilot with scripts/lock52.ts. The historical tests use only the listed aggregates in the browser. The Accuracy lab renders cumulative rates from pooled counts and case-weighted Brier losses. Intervals stay separate by period. Spatial matching expands the selected set on the original grid, clips edges and removes water cells before counting coverage.

The parent passes an already validated book or an explicit unavailable state. The lab reads as-issued base and adaptive probabilities, applies effective amendments as of the review and exports aggregates. It never calls the service, changes storage, retrains or drives routing. Existing log access, training, review and scenario controls retain their previous behaviour.

## V5.3 · Field checks

- scripts/stations53.py validates ten pinned inputs and creates the site fits and held-out summaries. scripts/reference53.py reuses the input parser and checks the estimates using another solver. Only the fitted summaries and scores enter the browser. The offline study does not request weather.
- src/flow/field53.ts projects the current group counts into two alternate copies of the drill and recomputes water, roads and assignment. The main state is preserved. The map classifies each edge as unverified, added, removed or common using the same graph in both cases. Rehearsed blockage relief starts at H+0. The rating of a reach excludes downstream dynamics.
- FieldChecks.tsx keeps form values and parsed files in transient view state. The local audit reads an existing issue and effective labels without writing. A change to the form invalidates its certification and result. Unmounting discards the preview. The exported audit contains aggregate performance and counts only. The blank sheet retains the selected day, issue timestamp and pilot checkpoints. Keep sheets private.
- Forecast APIs, credentials, field storage, adaptive weights and hydraulic equations were unchanged.

## V5.4 · Next-day accuracy

The Python pipeline in scripts/levels54.py reads eight versioned sources. It separates rule selection, calibration and paired testing. The prior forecast regression and per-station choices are locked by digest. scripts/reference54.py independently parses times and records, recomputes scores and optionally checks the TypeScript estimator with anonymous inputs over a local pipe. Only summaries, thresholds and model choices enter data/flow.

src/flow/NextDay.tsx and levels54.ts consume these summaries. The offline calculator selects a rule by instrument. Required endpoint measurements precede all optional data checks. The form creates neither alerts nor records. Edits invalidate an estimate, and changes to the date, instrument or view discard entered data. The historical export has no form argument. Optional evidence inputs and the original private log remain separate.

## CR-12 · V5.5 boundaries

Python scripts prepare four pinned derived JSON inputs outside the browser. The offline Field checks view reads those files, compares methods and exports historical aggregates. The street form uses component state only. It computes a nonnegative interval from local water minus road elevation, with twice the per-reading bound, then checks overlap with independently measured depth and its bound. The separate tailwater check includes uncertainty at the floor and top of a connected outlet. Submergence alone cannot establish flow direction. No link writes data to local storage, service, scenario engine, routing or forecast book. A command-line scientific receipt binds the original fit and four dated reports. Its later comparison checks the supplied fingerprint, input identity, issue reconstruction and elapsed target day. A local clock and an unsigned digest cannot authenticate publication time.

## V5.6 · Local evidence

Offline data flows from the checksummed local56 and outlets56 summaries to local56.ts and LocalEvidence.tsx. The render path groups disjoint dates by sample count and qualifying days by qualifying counts. The independent scripts/reference56.py and scripts/pairs56.py rebuild target timestamps and scores when the source archives are available. The offline renderer never opens the source records. scripts/verify56.mjs participates in the regular data gate.

The drain trace follows one selected branch on networks.survey, starts with the drill's roughness, local loss and outlet setting, and has no setter for the actual simulator. It reports a null path limit for a missing continuation. The inspection does not change water transfers or enter the daily learning path.

Review reads the in-memory Log passed by FieldChecks through readBook, parses unquoted CSV with the same parser as Street reports, applies the same observation checks to the issue-only view, and then independently checks the active owner confirmation, sources and markers across the batch. At most one original issue replay per eligible date. Existing learner time ordering and saved weather determine its probabilities. Uploaded content is discarded after processing, only aggregate counts remain. A sequence number cancels stale reads on changes or navigation. No endpoint, storage call, telemetry or street export was added.

## V5.7 · Matched morning reports

The offline app reads clock57.json only. scripts/clock57.py pairs one station code and the report two calendar dates earlier with two independently initialized forecasts of the same window. fit57.json holds the locked train-only normalization, coefficients and frequency. scripts/reference57.py uses a separate fixed-width decoder and full Newton fit. verify57.mjs independently recomputes probabilities and decision metrics at build verification. The optional scripts/checkpoint57.py is a manual, create-only external research transaction. No new app network route, dependency or forecast-log action.

Timed.tsx and timed57.ts implement the review. Morning rain can export only the historical study. Street & outlet reuses the checked reach chains from local56 and the instrument consistency checks from rapid55 in local component state, with no export or persistence. Planning trial reruns three fixed legacy counterfactuals once per panel mount and holds the result until both rounds are finished. Its anonymous export is separate from the forecast service. All interactivity is client-side.

## V5.8 · Evidence review

FieldChecks mounts Pilot58 on demand. The rainfall screen reads aggregate study58 and spatial58 JSON, changing only presentation and hypothetical costs. scripts/local58.py reads pinned external weather, with clock57 retaining its original default point for older callers. The reference calculation in scripts/reference58.py checks the numerical summaries. scripts/verify58.mjs checks the saved comparisons and invariants under verify:data. Offline tests need no raw measurements.

Survey58 uses pilot map geometry and audit58 to build a read-only directed graph from the existing accepted links and a user-selected subset of the assumed links. A backwards pass marks reachability. A forward pass propagates sets of unresolved segment IDs. The shortlist uses the union. Water routing, road access and dispatch logic do not read these selections. Planner record import uses browser file reads, explicit permission and generation counters to ignore stale async reads. Component state holds aggregate results and parsed anonymous pairs only for this view. File names, imported contents and local trial outcomes are never sent to the book.

## CR-18 · V6.0 review data flow

Validation receives the current log only after the existing read completes without a warning. ProspectiveReview.tsx alternatively accepts an explicitly selected JSON export. It validates the log with readBook and passes an ordered local-day calendar and separate CSVs to prospective60.ts. The original batch56 API wraps the same synchronous generator used by V6.0, discarding internal matches for existing callers. The V6.0 UI yields between sheets. A revision counter cancels obsolete results on reset, input or log changes and unmount. No storage API, weather fetch or write path is added to this review.

The corroboration pass matches each observation to its original saved issue, using the forecast-time weights and features and the latest effective evidence at review. The episode pass checks the training history at each original issue time, separately from later corrections. It counts planned checkpoint-days before filtering, holds incomplete or contaminated groups, and computes descriptive and eligible results separately. The export projects into aggregate statistics and omits identifiers and source records. Small groups may still disclose outcomes. The demo constructs a separate in-memory fixture with a fixed clock. See [review notes](V60-RESULTS.md).

## V6.1 · Keep persistence and eligibility separate

[Book parsing](../src/flow/book.ts) validates structure and preserves history. [Learning](../src/flow/learn.ts) resolves the last active entry at a cutoff, then checks maturity, forecast association, source type and reference uniqueness across the entire history available then. Removing evidence on read would destroy the correction trail and could make a second copy appear unique. A case-insensitive count prevents that. New writes reject reuse before appending.

The log, accuracy view and episode training check use the same eligibility filter. [Corroboration](../src/flow/local56.ts) extends the same reference counts with independent sheet IDs and requires marker stability, agreement and original forecast reproduction. Evidence checked after issue never enters the saved forecast. Input sheets, later weather estimates and simulation output remain separate.

## V6.3 local calibration

The third Vite entry uses the same simulator and access allocation as V6.1. Each contrast changes one setting from the survey reference. It validates 49 water snapshots before exposing five frames, then computes signed differences and retains ties. Switching storms cancels unfinished results. The page stores only in-memory comparisons. The separate Python study produces aggregate counts and errors from a pinned local archive. A second program verifies the same cohorts via an independent pivot and least-squares calculation. The offline page reads only those aggregates. No gauge value feeds the routing model, forecast book or a public alert.

## V6.4 planner trial

The fourth offline page loads a small [case snapshot](../src/flow/brief64.json). The [generator](../src/flow/brief64.ts) calls the same as-drawn model and allocation functions as the demo. A [replay](../scripts/replay64.ts) rebuilds all values including commute variations, hashes the case array and fails the check on drift. The participant therefore incurs no simulation delay during the timed rounds. The SHA-256 pin identifies the cases. It cannot authenticate the reviewer.

The [page](../src/flow/Planner64.tsx) keeps one session in memory. Inputs → locked round → untimed break → second locked round → debrief and optional download. The [scorer](../src/flow/planner64.ts) compares every answer to the frozen cases. Batch review recomputes scores locally, rejects unexpected fields and invalid dates, filters timing problems and incomplete responses, and excludes all eligible copies sharing a session ID or round start. It returns counts and role-specific summaries only. Times use elapsed browser time with a wall-clock comparison and a two-second discrepancy limit. This detects some pauses and clock problems but cannot prove an uninterrupted trial.
