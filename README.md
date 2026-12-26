# CrisisRoute

**Fictional exercise only. Do not use for emergency navigation.**

CrisisRoute is a tabletop drill for a facilitator and volunteers. A group can fill the nearest shelter and unintentionally take the only places another village can reach. Try the same road closure with two allocation rules, then investigate whether the constraint is access, available places or arrival order.

## Run the prototype

The downloadable release is a single self-contained **CrisisRoute.html**. Open that file in a modern browser. The app and its fonts work offline. The source tree's index.html is the development entry. Build the release before opening dist/index.html directly.

For development, install Node.js 22.12 or newer with npm. The verified environment used Node 24.24.0 and npm 11.21.3.

```sh
npm ci --no-audit --no-fund
npm run dev
```

For a production build and automated checks, run the following after installing dependencies. The Playwright install command needs access to its browser download service. If Chromium is already available, set the CRISISROUTE_CHROMIUM environment variable to the path of a compatible executable and skip the browser download.

```sh
npx playwright install chromium
npm run check
```

The check command runs Vitest, type-checks the source, builds the offline file and runs the Playwright browser suite. Run `npm run build` on its own to produce dist/index.html. Set CRISISROUTE_HTML to the absolute path of another release file to run `npm run test:browser` against that copy. Set DRILL_RECORDS to a local directory outside the repository for optional test screenshots and sample downloads.

## The two-minute drill

| Try this in Riverbend | Nearest-first | Coordinated | What to notice |
|---|---:|---:|---|
| Start with every road open | 100 | 100 | There are exactly 100 places. |
| Close B–West using the 5 min label | 60 | 100 | B’s alternative to West takes 26 minutes. A takes all of East under the simple rule. |
| Set arrival order to B → A | 100 | 100 | Reserving East for B avoids the gap with the same roads. |
| Decrease West to 30 places | 90 | 90 | Reopening B–West adds no places. A ten-place increase at West restores full coverage. |
| Reset, then close both roads to West | 60 | 60 | Either reopening helps 40. More places at the inaccessible shelter help nobody. |

Open **Assignments** to see the split between villages, **Travel times** to inspect detours, or **What if?** to compare one change at a time. Each estimate starts from the same coordinated plan. Applying a change recomputes both plans. Undo returns to the previous state before another edit.

Use the guide to restart the demonstration. Pick **Pine Valley** to try a second network with two closed links. Only X can reach both shelters within 10 minutes. Nearest-first assigns six of seven people. The coordinated plan gives one place at each shelter to X, three at North to Y, and two at South to Z.

## Reproduce a result

Select **Export** to save a versioned JSON drill and a separate plain-text report. **Import** loads only supported inputs, validates the full scenario and recalculates. Invalid files leave the open drill in place. **Reset** restores the selected town or the last imported starting state. Page reload clears unsaved state. No sign-in, backend, location service or external data feed is needed.

Import [the example](examples/blocked-road.json) and compare the resulting report with [the saved report](examples/blocked-road.txt). Both use synthetic data.

Version 1 uses a JSON object with format `CrisisRoute`, version 1, and scenario. Values are whole numbers. A scenario has a short name, 1–12 villages, 1–6 shelters and up to 60 distinct, two-way links. Location IDs begin with a letter, can use ASCII letters, digits, underscores and hyphens, and must be unique across all nodes. Each ID has at most 12 characters. The arrival order names every village once. Counts range from 0 to 9,999 per location. Road times are 1–1,440 minutes and the inclusive time limit is 0–1,440. Maximum file size is 100,000 bytes. Other topologies use the road list in place of a preset illustration.

## How the calculation works

- Dijkstra’s algorithm finds the shortest open trips. The map is schematic. Only the labelled links count. Crossing lines are not junctions.
- Nearest-first processes villages in their chosen order. It fills available eligible shelters by time and then by ID.
- Coordinated uses a residual network and integer maximum flow. Each person takes one place. Extra paths can reassign a place if doing so increases coverage. Stable IDs make repeat runs deterministic.
- The preview tests each closed link and each possible ten-place addition separately. It reports ties and losses by village. A larger overall total can accompany a worse outcome for a village.

The simulation has fixed times and splittable groups. It does not represent traffic, flood evolution, households, accessibility needs, safety, cost or fairness. Several allocations may cover the same number of people. The solver has no objective for total journey time. Coverage is a count of simulated assignments. No field impact has been measured.

## Verification and project history

- [Verification record](docs/VERIFY.md) covers the checks run, a reproduced layout defect and remaining review limits.
- [Original plan](docs/PLAN.md) preserves the pre-build acceptance criteria.
- [Project instructions](AGENTS.md) explain the evidence workflow. Raw chat records remain private.
- The GitHub workflow under .github/workflows runs the check command and archives the HTML after success. Its hosted run is pending.

React, React DOM, Scheduler, Lucide, Inter and Manrope license notices travel inside the offline file in a template named license-notices.
