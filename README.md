# StayFinder frontend

Repository Foundation — combined workspace activation.

The legacy React application remains under `apps/legacy`. The new CSR-only SvelteKit qualification host is under `apps/web`, with portable Svelte views in `packages/views` and framework-neutral contracts in `packages/contracts`. Laravel remains the authoritative backend. The qualification fixtures are not a production frontend or Laravel integration.

## Development

Use Bun 1.5.0. The legacy baseline is qualified with Node.js 22.x; the new toolchain is qualified with Node.js 24.22.3. From the repository root:

```sh
bun install --frozen-lockfile --omit=peer
bun run test --run
bun run build
bun run dev
```

For the new application with Node.js 24.22.3:

```sh
(cd packages/contracts && bun run check)
(cd packages/views && bun run check)
(cd apps/web && bun run check && bun run build)
(cd apps/web && bun run dev)
(cd apps/web && bun run playwright install chromium && bun run test:browser)
(cd apps/web && bun run vp test run --config qualification/vitest.node.config.ts)
```

Bun 1.5.0 is the required package manager and script launcher for both React and SvelteKit. Use root Bun scripts for legacy development, tests, build and preview. Preserve Node.js 22.x for legacy Node-shebang tooling; this is not a Bun runtime migration. The nested npm lockfile is preserved solely for the independent scratch compatibility reference, not as an alternative development or deployment installation path. The isolated Bun linker, explicit peer dependencies, legacy fallback allowlist and two compatibility pins preserve the legacy dependency edge graph and build bytes. Do not regenerate the lockfile casually. The Bits UI 2.24.3 patch removes a conflicting declaration import only; remove it when a verified upstream release fixes the declaration.

Candidate CI run [52193870493](https://github.com/kidusmw/HRS_Frontend/actions/runs/52193870493) qualified the exact combined workspace files. The initial combined lockfile had SHA-256 `8d7f3a3188e3a2b2133fd181474333ebb2a0e36b962d28cad49129d709c6550d` at activation. MSW 3.0.13 and axe-core 4.14.1 passed the isolated trial [52196742070](https://github.com/kidusmw/HRS_Frontend/actions/runs/52196742070), including strict unhandled-request rejection with zero origin-server calls and an intentional accessibility violation. Their activated lockfile has SHA-256 `3ba8badee8ca7f82a71b8e3d2aed176a417007cf4d0e17d52c74252c10086ea8`. Historical migration parity against `59a86fc23c9792752a20f7d56ecc265e699512e1` is retained as completed qualification evidence, not a permanent requirement that legacy source or build bytes never change. Frontend CI verifies frozen installation, same-source npm/Bun dependency and build parity, TypeScript 7 checks, deliberate type failures, browser tests, static serving, scoped lint/format and boundary probes. The independent npm parity job builds the same current source in two isolated scratch installations: the npm control explicitly disables workspaces, while the real candidate uses the root frozen Bun install and Bun script launcher. This reference check is not a supported deployment path. The combined foundation job tests and builds the current workspace without comparison to a historical source snapshot. The edge comparison does not prove identical peer-instance topology. Blocked dependency lifecycle scripts are reported rather than automatically trusted.

For optional legacy backend connectivity, create `apps/legacy/.env.local` with the authorized `VITE_API_BASE_URL`. The default remains `http://localhost:8000/api`.

## Hosting

Vercel's candidate config pins Bun 1.5.0 via bunx for both install and build, uses the frozen peer-omission policy, runs legacy tests/build via root Bun scripts, and serves `apps/legacy/dist`. Existing SPA rewrites and deployment protection are unchanged. The new SvelteKit host has not been released publicly.

The historical Dockerfile and .dockerignore remain preserved. The Dockerfile refers to /app/build and an absent ../nginx/default.conf. Vercel is the selected frontend hosting target; the owner has removed Render from the target architecture. Laravel hosting and the final allowed frontend origin remain deployment-phase decisions. Other historical external consumers, including the unqualified Docker recipe, are not claimed to be verified or retired. See [foundation exit evidence](docs/foundation-exit-evidence.md). Existing npm audit findings and bundle-size warnings remain separate debt. Authenticated application/API behavior remains deferred.

## Integration policy

Implementation branches target develop after technical qualification. Independent review of the complete Repository Foundation and explicit owner approval are required before promotion into main. The qualification fixtures establish the core stack, not full application, REST, or release readiness.

## HTTP and Query compatibility

Ky 2.3.0, TanStack Svelte Query 6.4.14 and Query Core 5.108.11 passed the bounded combined trial [52199809052](https://github.com/kidusmw/HRS_Frontend/actions/runs/52199809052). The activated lockfile SHA-256 is `3aeaa6143517b1aa02723002f980e5d66c2858d4305a9f90f3f5a533ad66f3ab`. The fixtures demonstrate Ky retry disabled, Query-owned bounded HTTP 5xx read retries, permanent failures, malformed successful payloads, single-attempt direct GET/POST and Svelte Query rendering in actual Kit Browser Mode. These are qualification fixtures, not the production transport or complete retry policy. Cancellation, rate-limit handling, session isolation, financial reconciliation and real Laravel integration remain separate REST gates.

## Portable Form and Table compatibility

TanStack Svelte Form 1.33.6 and Svelte Table 9.3.8 passed the combined trial [52201944329](https://github.com/kidusmw/HRS_Frontend/actions/runs/52201944329). The activated lockfile SHA-256 is `48b6b7a0ce9b368a9441d888398a0c63409b3f4e278a166b48147ee4947c3f4d`. The portable views package exposes representative qualification fixtures exercising invalid submission prevention, a host callback, column filtering, sorting and reactive row updates in Kit Browser Mode. They are not production guest forms or inventory tables, and do not perform HTTP or backend operations.

## Browser observability compatibility

Grafana Faro Web SDK 2.18.0 passed the combined trial [52203199284](https://github.com/kidusmw/HRS_Frontend/actions/runs/52203199284). The activated lockfile SHA-256 is `31845b131312552003f10add539faba2596192e471d7c5430037ec2dd6407af3`. The Browser Mode fixture uses an isolated SDK instance, no automatic instrumentation, a memory transport and synthetic input to verify allowlisted event and app metadata, rejection of raw errors/logs/unapproved events and pausing capture. No application initialization, receiver or production collection is enabled. Actual wire-payload privacy, unavailable receiver behavior, error deduplication, vitals, sampling, retention, source-map access and trusted trace destinations remain operational readiness gates.

## Source architecture gate

Run `node apps/web/qualification/architecture.ts` after the frozen installation with Node.js 24.22.3. The gate parses shared and host source (including Svelte instance/module scripts and template expressions), enforces direct imports, public view-contract exports, shared dependency declarations and client-only host file restrictions, and runs positive/negative parser fixtures. The existing Oxlint restriction probes remain. This static guardrail distinguishes local bindings and data-property names from global references; it rejects direct shared browser navigation, direct native form transport and forms without explicit synchronous default cancellation, while allowing ordinary data fields, host callbacks and same-document fragment links. For a portable form, cancel the browser submit event first and invoke the host callback or local form-state handler afterwards. Host-provided snippets can render route links; arbitrary native hrefs, dynamic elements and attribute spreads on navigation/submit controls require explicit policy review. These are conservative syntactic guardrails, not a security sandbox or a proof of SSR-safe lifecycle usage, absence of arbitrary indirect DOM effects, or third-party behavior. Extend the explicit shared-library policy only with an architecture decision. Extend the explicit shared-library policy only with an architecture decision.

## Continuous integration

`.github/workflows/ci.yml` consolidates the two previously independent workflows into parallel `Legacy npm parity` and `Combined foundation` jobs. The jobs preserve independent installations, runner versions and evidence artifacts; historical relocation comparisons are evidence, while permanent parity uses equivalent current source. Every pull request into develop or main runs both jobs, without path filtering, and manual dispatch remains available on eligible workflow refs. The renamed check contexts are `Legacy npm parity` and `Combined foundation`; Vercel remains a separate check. This deliberately prioritizes complete coverage over skipping documentation-only changes. Branch protection changes are outside this increment.
