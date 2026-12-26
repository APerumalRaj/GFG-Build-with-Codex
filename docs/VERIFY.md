# Prototype 0.1 verification

**26 December 2026 · Synthetic cases only**

Fictional exercise only. Do not use for emergency navigation.

The purpose of the drill is to make it possible to explain why places go unused and whether a single change would help. This is software verification. A facilitator has yet to try the exercise.

## Development record

| Stage | Decision and evidence |
|---|---|
| Understand and plan | Keep the question small enough to verify on paper. The original approved plan records both example networks and the safety boundary. |
| Build | Wrote acceptance tests first. The initial run stopped because the engine did not exist. Added independent calculation functions, then a browser interface. The first seven tests passed before the UI was connected. |
| Test | Used two independent algorithms in the reference checker. Floyd–Warshall supplies distances. An exhaustive search assigns each individual to an eligible shelter or leaves them unassigned. |
| Review | At 320 CSS pixels, the expand button overlapped the East shelter. Reserved space for map controls and shortened labels. The regression now passes at all 13 tested widths in both presets. Corrected a Playwright typing error by placing reducedMotion under contextOptions. |
| Document and package | Created example inputs and a report from the working export flow. The single-file build includes fonts and icons. A clean install reproduced the same bytes. |
| Automate | The local combined command passed. A GitHub Actions workflow repeats it on push, pull request and manual dispatch. No hosted job has been observed. |

## Checks performed

Tested on Linux with Node 24.24.0, npm 11.21.3 and headless Chromium 143.0.7499.0. The default browser download service returned HTTP 403 in this environment. The tests used a separately installed Chromium 143 binary from @sparticuz/chromium 143.0.4 through CRISISROUTE_CHROMIUM. This test dependency does not ship with the browser application.

| Command | Observed result |
|---|---|
| `npm ci --no-audit --no-fund` | Clean dependencies installed from the lockfile. |
| `npm test` | 11 tests passed. Includes 400 seeded cases and 256 closure patterns on an extended network. |
| `npm run build` | TypeScript passed. The production output is one self-contained HTML file. |
| `npm run test:browser` | 8 workflows passed. The suite fails on page errors and any attempted HTTP or HTTPS requests from the offline page. |
| `npm run check` | All three phases passed on the working tree and again after a clean install. |

Seeds 1–400 vary demand, capacities, order, travel times, budget and road state. For this set, tests compare optimal coverage and trip times, check conservation and eligibility, and check that removing a road or reducing capacity cannot increase coverage. A separate fixture adds a third shelter, a village-to-village road and a shelter-to-shelter connection. All 256 combinations of its eight road closures agree with exhaustive coverage. These bounded checks do not constitute proof over all possible inputs.

Browser workflows cover closure, order, capacity, reset, previews, undo, inclusive time limits, disconnected paths, JSON replay, report consistency, forged totals, rejection of invalid and oversized files, a second town, guide and map dialogs, zeroes, keyboard controls, custom networks and viewport checks. Screen widths in CSS pixels were 320, 360, 390, 412, 510, 511, 680, 780, 881, 940, 1024, 1280 and 1440. A 390-pixel keyboard test used Tab, Enter, arrow keys and Space.

## What to review next

Start a new Riverbend exercise and ask a first-time reviewer to close B–West. Observe whether they can identify the village without places, explain the 26-minute detour and distinguish the later capacity shortage. Record their wording and elapsed time only after an actual trial. No physical phone, Safari, Firefox, screen-reader audit, real road data or emergency validation is claimed.
