# Architecture V1.1 — implementation decisions and qualifications

This document accompanies the original [Architecture V1.1](architecture-v1.1.md), preserved as a historical source snapshot from the owner's library (27 December 2026). The following later owner decisions supersede conflicting text only in the areas listed. All other architecture decisions and acceptance gates remain in effect. This is not independent approval or production authorization.

## Owner decisions in force

- Integration flow: stable main; permanent develop for integration and checkpoint testing; short-lived descriptive branches from current develop; PRs and CI before integration, independent milestone review and explicit owner approval before promotion to main. Clean up only verified merged branches. This supersedes the original GitHub Flow wording in §§2, 16 and the roadmap where applicable.
- Bun 1.5.0 is the sole authoritative package manager for both legacy React and SvelteKit in development, CI and deployment. One root bun.lock; npm parity and the nested npm reference lock retired by explicit owner decision after qualified migration (PR 82). Historical lock/evidence remains in Git history at 87f53baca5038bd482b537f6707a0685ac56ed50. No active npm deployment exception.
- Vercel is the selected frontend target. Render is excluded; its live service state is unverified and no live retirement was performed. Backend hosting and final allowed frontend origin remain deployment decisions; backend PR 64 is separately tracked and must not bypass backend CI.
- Node-shebang tools remain on qualified Node versions: 22.23.5 for legacy and 24.22.3 for new toolchain. These are runtime choices for tooling, not an npm package-manager path. Use the app-specific .node-version files; root defaults to the legacy toolchain for root legacy scripts. CI uses exact pins. Vercel's actual runtime remains a deployment check.

## Second independent review disposition

| Finding | Implementation evidence / remaining gate |
| --- | --- |
| H1, M1, M2, M3 | PR 79: portable markup and binding fixes; 85 fixtures and 38 selected mutations detected; PR 80 expands to 89 fixtures. Static lint is not a sandbox. |
| M4 | PR 80: Node discovery in all three new source scopes; deliberate failing test probes retained. Browser Mode uses explicit browser-test convention. |
| M5, L1, L2 | PR 82: npm retirement, source-derived dev/preview smoke, Bun documentation, archive historical Docker recipe. |
| M6 | PR 81: Zod 4.6.7 in legacy and contracts; strict compiler compatibility verified. |
| L3, L5 | PR 83: ignore rules and permanent positive/negative probes; exact CI action/Node pins. App-specific version files record the same pins. |
| L6 | Original architecture and this addendum in repository; AGENTS.md links both and states integration policy. |
| L4 | Open low-severity isolation debt: bunfig hoists legacy-compatible dependencies including vite, vitest and @vitest/ui. Legacy Vitest 2 and Vite 5 may be transitively visible despite isolated linker. Direct source imports must obey package declarations and architecture lint. Keep qualified install topology until a separate isolated hoist-reduction trial verifies both applications, provider instances and legacy regressions. No claim of full transitive isolation. |
| L7 | Open low-severity peer debt: lock resolves @opentelemetry/api 1.10.0 while core 2.12.2 and several SDK peers require <1.10.0. Faro 2.18.0 is only exercised by a bounded memory-transport fixture, not production instrumentation. Before operational telemetry activation, qualify a compatible peer set, actual receiver/wire privacy, correlation and failure behavior. No silent override or claim of compatibility. |
| M7 | Route/role inventory remains the first Application Foundation task, before route ownership or coexistence implementation. |
| F04 | Governance blocker: require pull requests, Combined foundation and Vercel, up-to-date branches, block force-push/deletion on main and develop. Verify settings rather than assuming protection. |

The independent re-review must explicitly accept or reject remaining technical debt and distinguish it from later-phase work. Required deployment gates include verified hosted API origin/CORS and connectivity, preview deep links, authentication and actual deployment settings; no live hosting change is authorized by this record. No financial, inventory, identity or backend readiness is inferred from frontend fixtures.

## Review and promotion

Review the actual cumulative diff from main and the exact qualified candidate, not only this closure matrix. See [foundation exit evidence](foundation-exit-evidence.md). Green CI is necessary, not independent approval. Main stays frozen until independent approval, branch protection, required deployment verification and explicit owner authorization.
