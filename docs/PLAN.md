# CrisisRoute
## Flood preparedness through a shelter allocation drill

**Decision of 25 December 2026** · Solo entry for Build with Codex · **Submission target 4 January 2027**
**Status** Project selected. This is the proposed first release and its acceptance criteria. No product has been built or field-tested.

> In a fictional town with enough shelter spaces for everyone, why might 40 people still have no place they can reach? Change one road, compare two plans, then see which intervention addresses the actual problem.

### Who needs it

A local preparedness facilitator leads a tabletop drill with community volunteers. A paper route map can tell each group where its nearest shelter is. It is harder to see how one group's choice changes another group's options when roads close and spaces run out. The facilitator needs to explain what changed, how many people remain unassigned and whether reopening a road or increasing capacity would help more.

The general need is grounded in [Kerala's local disaster planning programme](https://sdma.kerala.gov.in/lsg-dm-plans/). The proposed user workflow still needs feedback from a facilitator. [ArcGIS](https://doc.esri.com/en/arcgis-pro/latest/tool-reference/ready-to-use/itemdesc-solvelocationallocation.html) already supports allocation with capacity limits. Our contribution is a short, reproducible exercise that makes a poor allocation, a physical access problem and a shortage of places visibly different.

**Boundary.** The first release is a training simulation on a fictional network. It cannot assess whether any real road or shelter is safe. Every screen and exported report must say “Fictional exercise only. Do not use for emergency navigation.” No real addresses, device location, personal records or live instructions.

## The two-minute demonstration

| Moment | Facilitator action | What a reviewer should be able to verify |
|---|---|---|
| 0–20 seconds | Open the town with all roads available. | A has 60 people, B has 40. East has 60 places and West has 40. All 100 can be assigned. |
| 20–45 seconds | Close the direct B–West road. Run the nearest-first plan with A first. | A takes East. B cannot reach West within the exercise limit. Forty people are unassigned while 40 places remain at West. |
| 45–75 seconds | Compare with coordinated allocation. | A uses 20 places at East and 40 at West. B uses 40 at East. Both shelters are full and the same roads remain closed. |
| 75–95 seconds | Reverse the order in the simple plan. | With B first the simple plan also covers 100. The original failure depended on arrival order. |
| 95–110 seconds | Reduce West to 30 places. | At most 90 can be assigned. Reopening a road cannot create the missing ten places. |
| 110–120 seconds | Restore capacity, reset and replay a saved exercise. | The inputs and results match. The report identifies the limit, road state, shelter usage and people still unassigned. |

These are hand-calculated expectations, not measured results. Let the reviewer change the order, budget and closures instead of relying on a fixed playback.

### A checkable town

Four nodes, four undirected roads, no other links. The 15-minute limit is a fictional exercise setting, never a recommendation. Travel times are fixed positive whole minutes. A trip of exactly 15 minutes is allowed.

| Road | Minutes | Initial state |
|---|---:|---|
| A to East | 6 | Open |
| A to West | 12 | Open |
| B to East | 8 | Open |
| B to West | 5 | Open |

With B–West closed, the remaining B–East–A–West detour takes 8 + 6 + 12 = 26 minutes. It exists but falls outside the limit. At a limit of 26 the detour must become eligible. The simple plan fills the nearest eligible shelter with space then tries the next one. If no place is available it records unmet demand. Village populations can split into individual places. Family groups, traffic queues, changing flood depth and special transport needs are outside the model.

## First release

1. **Set up the drill.** Load the four-node town. Offer keyboard-accessible controls for closures, village order, shelter places and time budget. Validate changes before computing. The diagram has a readable table equivalent.
2. **Compare on identical inputs.** Show the simple and coordinated plans side by side. For each village, display reachable shelters, shortest times, assignments and unassigned counts. Explain the first binding limit with the underlying numbers. Call mixed causes mixed.
3. **Test one change at a time.** Preview reopening each closed road individually or adding ten places to one shelter. Recompute from the same snapshot. Show the change in people served, ties, and any village whose allocation worsens. A comparison ranks modeled effects, not cost or real-world safety.
4. **Make a result reproducible.** Reset, export a versioned scenario with its assumptions and download a readable report. Reopen an exported scenario, validate it and recompute results. Never trust stored totals. Include the training label on both outputs.
5. **Check generality.** Supply a second small fictional network with a different topology and at least two closures. Include a hand-checked answer and an adversarial case where the simple plan is already optimal.

**Defer** live maps and feeds, full-city traffic prediction, weather forecasting, phones connected to a control centre, accounts, a server database and AI route advice. If time is short, keep a side-by-side table and manual change comparison before adding automated ranking or visual polish.

## Proposed design and technology

| Part | Choice | Reason |
|---|---|---|
| Interface | React, TypeScript and Vite, with a labelled schematic map and HTML tables | One browser app with reusable state and no paid map or AI service. A static build keeps deployment simple. |
| Calculation engine | Pure TypeScript module with no interface dependencies | Tests can exercise the exact decision logic used in the demo. No server or API keys are required. |
| Scenario format | Small, versioned JSON documents with explicit units and stable IDs | Reviewers can change a case, save it and replay it. Use only synthetic fixtures. |
| Verification | Vitest for calculations and scenario tests, Playwright for browser workflows | Check both numerical correctness and the experience from closure to exported report. |
| Delivery | GitHub Actions for repeatable checks, static release and optional GitHub Pages hosting | A downloadable build and setup instructions are the fallback. Publishing and submission need owner approval. |

Pin versions and verify setup during Build. There are no verified setup commands yet. A separate backend may be justified later if the project needs shared sessions. It adds no necessary capability to this release.

### Computation and limits

- Validate unique identifiers, existing endpoints, finite positive road times, a nonnegative travel budget and nonnegative whole-number counts. Reject malformed or oversized inputs with a clear reason. Keep the last valid state.
- Compute shortest paths from each village across open roads. Keep enough information to explain the route and to distinguish disconnected paths from paths above the time limit.
- Build a capacity network with a source, villages, eligible village–shelter pairs, shelters and a sink. Cap the village supply by population and each shelter by available places. Use integer maximum flow to maximise assigned people. Preserve deterministic ordering by stable ID so that a replay is explainable.
- Show one valid maximum allocation. Multiple allocations can tie. No claim of shortest overall travel time or equitable prioritisation follows from maximum coverage. Show village-level outcomes and do not automate policy decisions. Only consider a secondary travel-time objective if the verified core is complete.
- Compare each hypothetical intervention against the unchanged disrupted scenario. Never combine separate benefits by addition. If no option improves coverage, show that result.
- Suggested first limit for the editor is 12 villages, 6 shelters and 60 roads. Revisit after measurement. The correctness check uses much smaller cases.

Reference material for later work includes [Vite static deployment](https://vite.dev/guide/static-deploy.html), [Vitest](https://vitest.dev/guide/), [Playwright](https://playwright.dev/docs/intro) and [network flow with capacities and costs](https://developers.google.com/optimization/flow/mincostflow).

## Acceptance checks before release

| Case | Controlled change | Required outcome |
|---|---|---|
| Normal | All four roads open, original counts | Both plans assign 100. |
| Order trap | Close B–West, process A first | Simple assigns 60. Coordinated assigns 100. West has 40 unused places only in the simple plan. |
| Order control | Same closure, process B first | Both assign 100. Changing order cannot change maximum coverage. |
| Shortage | Keep B–West closed and set West to 30 | Coordinated assigns 90. Reopening B–West alone still gives 90. Restoring ten West places gives 100. |
| Two closures | Restore defaults then close both roads to West | Coordinated assigns 60. Adding places at West helps nobody. Restoring either link permits 100. |
| Time boundary | Close B–West and change the budget from 25 to 26 | The detour becomes eligible at 26. The shortest time remains 26. |
| No access | Close all links from B | B has no route. The report distinguishes disconnection from a full shelter. |
| Empty and invalid | Try zero demand, zero capacity and a negative count separately | Zero demand gives zero unmet and no undefined percentage. Zero capacity leaves all demand unmet. Negative input is rejected. |
| Alternative network | A second fixture with new IDs, 3 villages and 2 shelters | Results must agree with an independent small-case enumeration. No logic keyed to the example names. |
| Replay | Export a changed case, reset, reimport and run both plans | Same inputs, allocation totals, warnings and explanation. An invalid import leaves the prior scenario intact. |
| Usability | Complete the core exercise using the keyboard on a narrow viewport | Every result is available as text. No essential information relies on colour or hover. |

**Independent reference.** For the second fixture use X = 2, Y = 3 and Z = 2 people. North has 4 places and South has 3. Direct links take X–North 5, X–South 9, Y–North 7 and Z–South 6 minutes. Add Y–South 4 and Z–North 5, then close both added roads. At a 10-minute limit only X can use either shelter. Processing X, Y, Z in that order gives 6 people served in the simple plan. Assign one X to each shelter, all Y to North and both Z to South to serve all 7.

**Release gate.** Check every tiny fixture against a separately written exhaustive assignment enumerator. Target at least 100 reproducible generated small cases with recorded seeds, including ties, zeroes and disconnected nodes. Every solution must conserve demand, use only eligible paths, respect capacity and serve at least as many people as the simple plan. Decreasing capacity or removing a road must never improve maximum coverage. Preserve failures as regression cases. One unresolved violation blocks release of the affected feature.

**Value check.** If a reviewer is available, let them change a closure without coaching and ask them to identify the unassigned village and the reason. Record what they actually understand and how long it takes. A solo walkthrough is a rehearsal, not user validation. Report simulated coverage and user comprehension separately. Do not claim people saved or field accuracy.

## Delivery plan

One person, 36 focused hours assumed. The dates are internal targets in India time. Confirm the organiser's cutoff independently of the 4 January submission target.

| Date | Hours | Deliverable and stop condition |
|---|---:|---|
| 25 Dec | — | Selection and planning. Review the fictional fixtures and scope. |
| 26 Dec | 5 | Start Build only when authorised. Define the scenario format, route calculations and expected outputs. Check closed roads and the 15-minute boundary. |
| 27 Dec | 6 | Implement and verify both allocations and the independent checker. Resolve any disagreement before adding visual features. |
| 28–29 Dec | 7 | Connect the controls, map, accessible results table, order swap and shortage explanation. Complete the three main demo states. |
| 30 Dec | 4 | Finish the comparison of interventions, reset, saved scenario and report. Cut automatic ranking first if the core needs work. |
| 31 Dec | 4 | Test the independent fixture, invalid inputs, browser flow and repeatability. Freeze feature scope. |
| 1 Jan | 3 | Review failure cases, accessibility, privacy and limitations. Retest corrections. |
| 2 Jan | 4 | Verify clean setup, build, automated checks and release instructions. Prepare the runnable handoff. |
| 3 Jan | 3 | Rehearse the two-minute story, check the exact release, review evidence and verify any authorised public links. |
| 4 Jan | Buffer | Owner reviews and submits if ready, within the verified official window. |

If fewer than 30 hours are available, drop automatic intervention comparison and extra visuals. Keep both networks, manual what-if controls, reproducible verification and clear limitations. If the full release cannot be verified, document the gap rather than marking it complete.

### What to record while working

| Stage | Evidence to keep |
|---|---|
| Understand | User problem, alternatives, public examples and why this scope was chosen. |
| Plan | This decision, the two hand-calculated fixtures, risk boundaries, acceptance checks and scope cuts. |
| Build | Focused changes and actual commit references, including alternatives rejected for specific reasons. |
| Test | Exact commands, seeds, expected and actual results, failures and successful reruns. |
| Review | A concrete issue, its correction and a recheck, or the review performed and any remaining uncertainty. |
| Document | Setup and demo instructions verified against the release. |
| Ship | Authorised public URL or runnable release, version and fresh-launch check. |
| Automate | Repeatable test workflow, real run result and how a failure is surfaced. |

Keep public decisions and verified commands with the project. Keep chat transcripts and session records separate and private. At each milestone record actual capabilities, visible model and effort where available, limitations and next action. Record missing telemetry as unavailable. Review the staged file list before every future commit. The [organiser's rubric](https://www.geeksforgeeks.org/build-with-codex-access-code) is the source for the submission requirements.

**First task after plan approval** — write failing acceptance tests for the two small networks, then build the smallest calculation engine that satisfies them. No deployment, external communication, visibility change or submission is part of this plan.
