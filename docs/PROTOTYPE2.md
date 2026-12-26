# CrisisRoute 0.2 • Velachery flood exercise
## Requirements consolidated before development • 26 December 2026

**User and purpose.** A district collector coordinating the next briefing needs to decide where to request field checks, how much shelter space and transport to prepare, which routes to review, which communities still lack a plan, and what information is fit to share. The owner requested real geography, history, rainfall, possible inundation, road or traffic impacts, allocation and practical guidance. This is a planning exercise pending validation by local experts. No automated warning, dispatch or declaration of safety is authorised.

### Acceptance criteria

| Question for the collector | Observable result |
| --- | --- |
| Where is the problem? | Show mapped Velachery streets, water, recognisable place names, an extent boundary and the limits of the selected area. Inspect a location on the map, including a pasted coordinate. |
| How much rain, and over what interval? | Compare a repeatable historical or scenario rainfall series with manual rain totals. Label units, window, source, time, validity and assumptions. Timing must affect the calculation. No silent substitution of old data for current conditions. |
| Where could water collect? | Use available topography and historical evidence. Map relative exposure over time. Distinguish scenario screening from measured inundation and provide a way to check changes in assumptions. |
| Which homes might be affected? | Count mapped structures overlapping flagged cells by area. Distinguish residential tags from unknown uses. Do not infer flood depth, occupants, addresses or confirmed submerged homes. |
| Which links or sites need checks? | Route along actual connected streets, flag exposure and restrictions, support field closure updates, show rerouting and distinguish modelled traffic pressure from observations. A blocked or excluded link cannot carry a recommended exercise route. |
| What should teams prepare? | Use editable group counts and centre capacities, account for site status and access, show per-area assignments, shortfalls, transport and resource assumptions. Separate an inaccessible site from a lack of places. |
| What can I tell others? | A dated, traceable briefing for internal review lists exposure, uncertainty, actions, and outstanding needs. A draft advisory remains unsent. Make the scenario reproducible and label every export. |
| Can a reviewer trust it? | Reproduce known inputs, compare the model with independent checks, exercise failures and keyboard/mobile layouts, retest the packaged build, document limitations and keep separate milestone evidence. |

### Decision rules

Use one real, inspectable pilot area before considering wider coverage. Reject unsupported locations explicitly. Retain the earlier synthetic drills for comparison. No live personal data, incident feed credentials, inferred evacuation orders or public release. Prefer reproducible local data over a dependency on remote servers at demo time. Refreshing a feed must be an explicit action. If a needed input is unavailable, investigate a second source or a bounded, labelled alternative before deciding its scope. Record these decisions separately in the data review before coding.
