# Architecture and trust boundaries

The existing React/TypeScript Vite project bundles a self-contained offline HTML. Older drills remain available by hash. The current private Sites Worker embeds the same app and uses an R2-backed forecast book. There is no runtime LLM dependency.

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
