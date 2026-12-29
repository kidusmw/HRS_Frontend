# Repository Foundation — exit evidence and pending decisions

## Scope and candidate

Evidence baseline: `eb4e48dc0b35e07232333cf694388730d5d3049c` (develop). Stable main: `5a9c8ab40abbfc7a0bf47d2866ea5645af6f4326`. This record is not independent approval, main promotion or deployment authorization.

## Evidence register

| Gate | Evidence | Disposition |
| --- | --- | --- |
| Legacy correction | [PR 63](https://github.com/kidusmw/HRS_Frontend/pull/63), [PR 64](https://github.com/kidusmw/HRS_Frontend/pull/64) | Existing build correction and isolated walk-in fix are on main. |
| Relocation | [PR 65](https://github.com/kidusmw/HRS_Frontend/pull/65) | Preserved legacy files, tests, build and protected preview serving evidence. Authenticated API behavior not qualified. |
| Bun workspace and combined stack | [PR 66](https://github.com/kidusmw/HRS_Frontend/pull/66), [PR 67](https://github.com/kidusmw/HRS_Frontend/pull/67) | Frozen isolated installation, explicit peer policy, preserved legacy compiler/test runner, typed SvelteKit host and packages. |
| Representative tool compatibility | [PR 68](https://github.com/kidusmw/HRS_Frontend/pull/68) through [PR 71](https://github.com/kidusmw/HRS_Frontend/pull/71) | MSW/axe, Ky/Query, Form/Table, Faro fixtures; not real application/production integration. |
| Architecture enforcement | [PR 72](https://github.com/kidusmw/HRS_Frontend/pull/72), [run 52205282619](https://github.com/kidusmw/HRS_Frontend/actions/runs/52205282619) | 18 negative and 4 positive fixtures; static guardrail, not security boundary or proof of lifecycle correctness. |
| Consolidated CI | [PR 73](https://github.com/kidusmw/HRS_Frontend/pull/73), [run 52206593843](https://github.com/kidusmw/HRS_Frontend/actions/runs/52206593843) | Independent npm parity and combined foundation jobs passed, Vercel passed. All prior gates retained. |

The historical pinned Bun baseline comparison established relocation and toolchain migration parity. Following independent review F01, permanent CI compares legacy dependency edges and build bytes between equivalent current-source npm and Bun builds in the independent parity job, not against historical application output. The combined job still runs current legacy tests/build and all new stack gates. Edge equality is not identical peer-instance topology. Existing legacy audit findings and bundle-size warnings are not resolved by this phase. Root install alias uses the same peer omission policy as Vercel and CI.

## Deployment consumer classification

| Consumer | Verified facts | Remaining gate |
| --- | --- | --- |
| Vercel legacy preview | Root configuration bootstraps Bun 1.5.0, installs frozen with peer omission, runs tests/build, serves apps/legacy/dist and retains SPA fallback. Protected preview and CI status are qualified. | No claim that develop was publicly deployed, or that authenticated API/production coexistence passed. |
| Legacy Dockerfile | File preserved under apps/legacy. Uses Node 20, npm ci, copies /app/build although verified Vite output is dist, references ../nginx/default.conf which is absent from repository. | Existing recipe is not qualified; actual active/unused status unknown. |
| Render (historical, excluded from target architecture by owner) | No Render service configuration in candidate frontend repository. The owner requested removal of Render-related configuration; backend [PR 64](https://github.com/kidusmw/HRS_Backend/pull/64) proposes removal of its hard-coded CORS origin. | No live service retirement or shutdown performed. Final hosted frontend origin and real Laravel connectivity require deployment qualification. |
| New SvelteKit host | Static fallback and representative dev/static deep-link smoke tested in CI. | Public hosting, cross-app routing, real role/tenant/session handling and production release separate gates. |

**Owner disposition:** Vercel is the selected frontend hosting target; Render is excluded. The backend hosting choice and final CORS origin will be determined at deployment qualification. Retain the historical Docker recipe and npm lock as evidence; no live service deletion, production deployment, or unrelated Docker remediation is authorized. Other required external consumers, if any, must still be verified before promotion.

## Review handoff and promotion gates

- Recheck exact final candidate, immutable CI evidence, and source/diff scope. Review architecture guardrail false positives and blind spots, peer isolation and the declaration-only Bits UI patch.
- Render has been excluded from the intended architecture by owner direction. Any other required external deployment consumers must be verified or explicitly deferred; final hosted CORS and authenticated integration remain deployment gates.
- Independent foundation review must cover the cumulative changes from stable main and return a clear verdict with blockers and limitations.
- Owner explicitly approves promotion to main after review; until then keep main unchanged. Branches reported unprotected during PR 73; detailed protection API was inaccessible. No protection change is implied.
- Application Foundation, real REST and shared authentication, visual baselines and human approval, operational telemetry, security/financial/inventory checks, and production cutover retain their own acceptance criteria. This record does not waive them.

## Independent review remediation F01

The frozen candidate `6b246e3d64518d703941f0a11aeaf2becf5ba2d7` received REQUEST CHANGES. F01 removes the immutable historical build constraint from permanent CI without removing same-source npm/Bun parity or current regression/build gates. The bounded scratch-only trial [52211086303](https://github.com/kidusmw/HRS_Frontend/actions/runs/52211086303) passed in both jobs: the same benign HTML title edit was accepted, equivalent current-source dependency graphs and build output matched, deliberate corruption was rejected, and restoration passed parity again. The four trial-only steps have been removed. Final CI of the permanent workflow is required before integration; the independent re-review remains required before foundation exit. F02 was subsequently implemented and qualified; its remaining external-consumer disposition is recorded below. F03 source enforcement, F04 branch protection and independent re-review remain open. No main promotion.

## Independent review remediation F02

The diagnostic trial [52212055153](https://github.com/kidusmw/HRS_Frontend/actions/runs/52212055153) confirmed npm 10.9.9 root and nested install resolution fails on workspace:* (EUNSUPPORTEDPROTOCOL); ordinary nested npm ci fails EUSAGE. Explicit workspace opt-out in a full scratch checkout passed install, 18 tests, byte-identical build and unchanged legacy lock in both cwd and prefix forms. Owner direction supersedes the proposed npm deployment workaround: both active frontend applications must use Bun. Root legacy dev/test/build/preview scripts, both CI candidate builds, and Vercel candidate install/build commands use Bun 1.5.0. Keep Node-shebang tools on their qualified Node versions and retain the independent npm parity oracle solely as a scratch migration reference; never use it as the active install path. No dependency or lockfile changes. Final CI and Vercel preview qualification required. Final candidate CI [52212906259](https://github.com/kidusmw/HRS_Frontend/actions/runs/52212906259) and Vercel passed; frontend Bun standardization was integrated at `90cab45779654aa609b8fbffbe3141e9d699932d`. The owner subsequently excluded Render from the target architecture and requested removal of its related configuration. The isolated backend CORS change is pending review in [PR 64](https://github.com/kidusmw/HRS_Backend/pull/64). Render service settings were not accessible; no live service was changed or deleted. Final hosting and CORS qualification remain separate from foundation integration.

## Independent review remediation F03

Replace blanket identifier matching with lexical binding and reference-context checks, preserving import and server-file restrictions. Add positive probes for location/history/cookie data fields, local bindings, computed data properties, DOM focus and host callbacks, and negative probes for direct global navigation, aliasing browser roots, native links, default form submits, form action overrides and spread bypasses. The guardrail intentionally restricts direct native navigation and transport in portable views; it does not prove all indirect effects, arbitrary dataflow or SSR-safe lifecycle. The formatter trial [52213614926](https://github.com/kidusmw/HRS_Frontend/actions/runs/52213614926) passed 34 negative and 13 positive cases, scanned all 14 current source files, and passed both jobs and Vercel. The exact formatted checker blob `27ffa8eb57aaec1d7e255410b5c6ca1ce39de003` is committed; temporary relay removed. Final permanent CI required before integration. Render was subsequently excluded by the owner in frontend PR 78; backend CORS PR 64 remains separate. F04 and independent re-review remain open.

## Second independent review — R02-A

The re-review of `70ab0e0a74b6ff90eb0be93129bc3c3607b55958` returned REQUEST_CHANGES: the boundary lint rejected legitimate portable controls, host-provided links, and named handlers; additional false positives and blind spots remained. R02-A permits these ordinary UI patterns without moving transport, routing decisions or authentication into shared views. Direct literal internal links, explicit native transport, prohibited imports, global network/storage references, raw HTML and escaping shared CSS imports remain restricted. Dynamic destinations, forwarded values, indirect DOM operations and handler default cancellation require behavior tests and review; this lint is not a sandbox.

Trial [52494312183](https://github.com/kidusmw/HRS_Frontend/actions/runs/52494312183) passed 59 negative and 26 positive source fixtures, walker/manifest/parse-failure checks, 38 of 38 deliberately disabled selected rules/traversal paths detected by assertions, all regular CI checks and Vercel. Qualified formatted checker blob: `c628ee0ead257112efba91bfa729167bbfa00ebc`. The trial mutation/formatter relay is removed from the permanent workflow; permanent self-tests remain. This is targeted mutation evidence, not exhaustive mutation coverage. Final trial-free CI and independent re-review remain required. M4 ordinary unit-test discovery, M6 Zod security and remaining housekeeping are separate increments. F04 branch protection and actual API connectivity remain promotion blockers. No backend or main changes.

## Second independent review — R02-B (M4)

Node Vitest discovery now includes ordinary colocated JS/TS test and spec files in web, contracts and views source, alongside the existing Node qualification tests. Browser Mode retains its existing explicit browser-test convention. Shared Vitest/Vite tooling is development-only and pinned to the qualified instances; contract production type checks remain separate from test-runner types. Trial [52498041503](https://github.com/kidusmw/HRS_Frontend/actions/runs/52498041503) passed both jobs and Vercel, with five Node tests, seven browser tests and 18 legacy tests. Deliberate failing ordinary tests in each of the three source scopes were discovered and failed their sentinel assertion; restoration returned the suite to green. The permanent CI discovery probes remain, but the temporary formatter relay is removed. Final exact-head CI is required. This is Node discovery evidence, not a claim of real Laravel integration, complete test coverage or Browser Mode discovery beyond its current convention.
