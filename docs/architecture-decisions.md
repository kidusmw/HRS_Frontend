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
| F04 | Historical governance finding; superseded by the explicit owner waiver below. PR/CI discipline remains required. |

The independent re-review must explicitly accept or reject remaining technical debt and distinguish it from later-phase work. Required deployment gates include verified hosted API origin/CORS and connectivity, preview deep links, authentication and actual deployment settings; no live hosting change is authorized by this record. No financial, inventory, identity or backend readiness is inferred from frontend fixtures.

## Review and promotion

Review the actual cumulative diff from main and the exact qualified candidate, not only this closure matrix. See [foundation exit evidence](foundation-exit-evidence.md). Green CI is necessary, not independent approval. Main stays frozen until independent approval, required deployment verification and explicit owner authorization. F04 is owner-waived, not implemented.

## Third independent review and R04 disposition (29 December 2026)

R03 returned REQUEST CHANGES for three Medium architecture checker defects; the combined toolchain independently passed. The supplied R03 summary is the authority for this cycle; original detailed report and reproduction scripts were unavailable. All R04 cases were independently reconstructed, not claimed to be the original reviewer scripts.

| Finding | Current disposition |
| --- | --- |
| R03-01 | R04-A: separate Svelte module/instance and template-fragment lexical scopes, restrict browser-only contract constructors, catch compact and comment-separated escaping CSS imports. Implementation qualification passed; independent closure pending. |
| R03-02 | R04-B: public workspace exports do not bypass direct dependency declarations. Runtime source needs a direct dependency, peer or optional declaration; development-only declarations are insufficient for these workspace edges. Implementation qualification passed; independent closure pending. |
| R03-03 | R04-C: permit ordinary host callbacks named submit/requestSubmit, reject locally evident DOM form methods (including typed bindings, initializer aliases and Svelte form bind:this). Implementation qualification passed; independent closure pending. |
| F04 | Owner explicitly waived branch protection for this solo-developer project on 29 December; R03 accepted the waiver. Neither branch protection nor repository rulesets were configured by this work. PR/CI workflow and independent review remain required. |
| L4 | R03 accepted deferral, not closure. Complete isolated hoist reduction before substantial application development. |
| L7 | R03 accepted deferral, not closure. Resolve peer incompatibility and qualify real telemetry before operational activation. |
| Hosted API | High promotion blocker from R03: deployed legacy bundle configured Axios for http://localhost:8000/api. Vercel build success does not establish hosted Laravel connectivity. R04-D deferred; backend, environment and hosting configuration unchanged. |

Static checks are bounded lint, not a sandbox, full CSS parser, whole-program type/data-flow analyzer or proof of runtime transport ownership. The independent reviewer must challenge the actual corrected candidate and determine whether any remaining gaps block approval. Route/role inventory may be preparatory; substantive Application Foundation implementation requires independent foundation acceptance. No main promotion is authorized.

## Fourth independent review (R05) and bounded R06 follow-up (30 December 2026)

R05 independently APPROVED the exact R04 candidate `ca0ab9c889d1de3c955a89c1590faaf6717c3443`. PR 85 was squash-integrated into develop at `01b652696055370cd0f2e54397c9a268d1ff2428` with identical tree and explicit owner authorization. R03-01/02/03 are closed by that review. The supplied R05 review is the source of the following findings and accepted deferrals; earlier pending dispositions above are historical.

- R06-A: reject the six reported Node runtime globals in shared contracts and views, even when Node ambient types are available. Preserve ordinary local bindings and property names. Node types remain for tooling/declaration compatibility; the runtime constraint is not an exhaustive list of all possible Node APIs.
- R06-B: reject locally evident indirect native form submission, including DOM element types, form owners, collections/iteration, named lookup, assignments, native bindings and direct Svelte action parameters. The .form member is deliberately conservative, even for an otherwise untyped receiver; assignment tracking is flow-insensitive and may over-restrict mixed-use bindings. Ordinary host callbacks, including named submit/requestSubmit, remain allowed when not inferred native. This is bounded lint, not a whole-program DOM provenance proof.
- Owner authorized correcting formatting failures without separate per-failure approval. Permanent CI generates and validates a formatter patch on a disposable committed-tree copy on formatting failure, exposes it in the evidence artifact, and fails the original revision. Implementer applies the correction to the implementation branch and requalifies. No automatic CI write credentials, pushes, or silent tested-tree substitution.
- R05 Low observations: DOM type-reference directives, dev-only test-import false positives, legacy Svelte directive rejection, and historical evidence presentation. The first three remain recorded, not fixed; the evidence heading is clarified. Accepted lint limitations include indirect global access/eval, escaped CSS and arbitrary runtime DOM behavior; rely on review and behavior tests rather than endlessly extending the checker.
- R05 reported pre-existing legacy dependency advisories (178 total, seven critical; axios and xlsx high advisories). Counts reflect that review, not a new audit. Track separately before production; no dependency upgrade in R06.
- R05 verification limits: Linux local run; scratch-only preinstalled Chromium substitution for unavailable pinned browser, no Firefox/WebKit, live Laravel or Vercel setting checks. R06 targeted CI does not eliminate those broader deployment limitations.

Both R06 fixes and the formatting mechanism are implementation-qualified; focused independent acceptance of PR 86 and owner integration approval remain required. Stop checker expansion once the bounded review is accepted; M7 route/role inventory precedes route ownership, L4 before substantial app development, L7 before actual telemetry activation, and server-render/hydration qualification during Application Foundation. R04-D actual hosted API and Vercel deployment checks remain main promotion blockers. F04 owner waiver remains in effect. Main promotion is not authorized.

## M7 inventory and R06 integration disposition (30 December 2026)

Owner authorized squash integration of R06 in PR 86; develop `95e8d773156ac7ce1f1732cbaa072d35bbcabb3b` is tree-identical to final green candidate. Repeat focused independent review was omitted, superseding the earlier pending requirement for that bounded increment only; R05 remains the independent Repository Foundation acceptance. See [M7 route and role inventory](m7-route-role-inventory.md) for frozen frontend/backend source references, all 43 legacy paths, exact role boundaries and conditional ownership proposal. No product route ownership or shared-auth policy change is approved here. L4 remains a prerequisite to substantial Application Foundation work; hosted API and deployment checks remain main promotion blockers.

## L4 dependency isolation disposition (30 December 2026)

M7 was integrated in PR 87 at `0bd4f344dfbc9a5458c17ac4c49c9107eee1335b`, tree-identical to its qualified candidate. L4 is implementation-qualified in PR 88: retain Bun 1.5.0, isolated linker, peer omission, and a single explicit hoist pattern, zod. Replace the other 439 entries with three exact-version package extensions: Recharts 2.15.4 optional peer @types/react, Bits UI 2.24.3 and Svelte Toolbelt 0.10.7 dependencies csstype 3.1.3. These repair package-local declaration resolution. The one retained hoist is a deliberate compatibility exception for @hookform/resolvers 5.2.2 importing zod/v4/core: the diagnostic proves it resolves the same Zod 4.6.7 instance as legacy. Do not expand the hoist list without evidence; do not pursue zero hoisting as a prerequisite to feature development. Revisit the exception and extensions when upgrading or retiring the corresponding packages.

The exact Bun-generated lockfile is committed; the qualified comparison preserved all 807 distinct package identities/source/integrity records and the normalized existing regular/optional dependency edges outside the intended extensions. This is bounded comparison evidence, not proof of all peer/runtime edges. The installed shared fallback directory decreased from 326 entries to one; root-owned tooling dependencies and package-specific peer resolution remain as before, so do not describe this as complete transitive isolation. All permanent CI gates and Vercel passed on the qualified trial. Temporary qualification workflow is removed for final clean CI; no new architecture checker or broad test framework. L4 closure upon clean integration removes the remaining hoist prerequisite for Application Foundation. L7 telemetry qualification, actual hosted API and coexistence gates, and main promotion authorization remain outstanding. No additional independent review is claimed or required for this bounded compatibility remediation under the owner-directed pragmatic scope.
