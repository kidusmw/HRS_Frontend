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
| Render and other external consumers | No Render service configuration in candidate repository. External service settings not verified. | Usage and root/build paths unknown. No migration or retirement authorized. |
| New SvelteKit host | Static fallback and representative dev/static deep-link smoke tested in CI. | Public hosting, cross-app routing, real role/tenant/session handling and production release separate gates. |

**Proposed disposition, subject to explicit owner confirmation:** Vercel is the sole qualified frontend hosting path for the foundation; preserve Docker/Render historical files and the nested npm lock. Defer external container/Render remediation and reverse-proxy decisions to deployment qualification only if the owner confirms these consumers are not required for current service continuity. If either is active or required, obtain its settings and reproduce its install/build/serving before promotion. Do not treat this proposal as closure, deletion, retirement, or approval to change production.

## Review handoff and promotion gates

- Recheck exact final candidate, immutable CI evidence, and source/diff scope. Review architecture guardrail false positives and blind spots, peer isolation and the declaration-only Bits UI patch.
- Confirm actual external deployment consumer status or approve explicit limited deferral; no unresolved required legacy relocation blocker.
- Independent foundation review must cover the cumulative changes from stable main and return a clear verdict with blockers and limitations.
- Owner explicitly approves promotion to main after review; until then keep main unchanged. Branches reported unprotected during PR 73; detailed protection API was inaccessible. No protection change is implied.
- Application Foundation, real REST and shared authentication, visual baselines and human approval, operational telemetry, security/financial/inventory checks, and production cutover retain their own acceptance criteria. This record does not waive them.

## Independent review remediation F01

The frozen candidate `6b246e3d64518d703941f0a11aeaf2becf5ba2d7` received REQUEST CHANGES. F01 removes the immutable historical build constraint from permanent CI without removing same-source npm/Bun parity or current regression/build gates. The bounded scratch-only trial [52211086303](https://github.com/kidusmw/HRS_Frontend/actions/runs/52211086303) passed in both jobs: the same benign HTML title edit was accepted, equivalent current-source dependency graphs and build output matched, deliberate corruption was rejected, and restoration passed parity again. The four trial-only steps have been removed. Final CI of the permanent workflow is required before integration; the independent re-review remains required before foundation exit. F02 deployment consumers, F03 source enforcement, F04 branch protection and independent re-review remain open. No main promotion.

## Independent review remediation F02

The diagnostic trial [52212055153](https://github.com/kidusmw/HRS_Frontend/actions/runs/52212055153) confirmed npm 10.9.9 root and nested install resolution fails on workspace:* (EUNSUPPORTEDPROTOCOL); ordinary nested npm ci fails EUSAGE. Explicit workspace opt-out in a full scratch checkout passed install, 18 tests, byte-identical build and unchanged legacy lock in both cwd and prefix forms. Owner direction supersedes the proposed npm deployment workaround: both active frontend applications must use Bun. Root legacy dev/test/build/preview scripts, both CI candidate builds, and Vercel candidate install/build commands use Bun 1.5.0. Keep Node-shebang tools on their qualified Node versions and retain the independent npm parity oracle solely as a scratch migration reference; never use it as the active install path. No dependency or lockfile changes. Final CI and Vercel preview qualification required. Render's actual service settings remain unknown; backend main config/cors.php explicitly allows https://hrs-frontend.onrender.com, so do not assume retirement. If Render is required, configure and verify Bun from the repository root with static publish path apps/legacy/dist and existing SPA fallback, with owner approval. Do not change CORS, live service settings, Docker, or main in this increment.

## Independent review remediation F03

Replace blanket identifier matching with lexical binding and reference-context checks, preserving import and server-file restrictions. Add positive probes for location/history/cookie data fields, local bindings, computed data properties, DOM focus and host callbacks, and negative probes for direct global navigation, aliasing browser roots, native links, default form submits, form action overrides and spread bypasses. The guardrail intentionally restricts direct native navigation and transport in portable views; it does not prove all indirect effects, arbitrary dataflow or SSR-safe lifecycle. A temporary pinned formatter relay is used for qualification only; remove it and qualify the exact committed checker before merging. F02 external hosting and F04 remain open.
