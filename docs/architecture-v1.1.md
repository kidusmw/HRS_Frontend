# StayFinder — Frontend Architecture & Implementation Roadmap

**Revision:** 1.1 — all 18 technology decisions retained; independent review qualifications incorporated; owner acceptance of this revision and next work scope pending  
**Date:** 27 December 2026  
**Scope:** StayFinder V1 frontend modernization  
**Repositories:** `kidusmw/HRS_Frontend` and `kidusmw/HRS_Backend`  
**Design reference:** `stayfinder-v3.1.html`

## 1. Executive direction

Build a new Svelte 5 frontend from the existing frontend `main`, preserving the current React application during coexistence. The new application will initially be a client-rendered SvelteKit application consuming Laravel REST APIs. Laravel remains the sole authoritative backend. Future Inertia integration is a separate initiative: preserve the presentation layer and replace the application-host infrastructure when the backend is ready.

The goal is a coherent, maintainable product architecture for a solo developer working with coding agents. Prefer native platform features, focused libraries, explicit ownership and demonstrable correctness over speculative abstractions or elaborate infrastructure.

**Approval status:** All 18 scheduled architecture topics have been approved by the user. These approvals establish direction, not permission to bypass compatibility checks, modify backend security work, merge PRs, or deploy. The supplied final independent review returned APPROVE WITH QUALIFICATIONS. This revision incorporates its 15 findings as policy clarifications and milestone gates. It does not assert that implementation gates have been passed. The proposed identity-coexistence policy in section 11 requires owner confirmation before cross-app rollout. No repository changes are made by this document.

## 2. Approved decisions register

| Topic | Decision |
|---|---|
| Repository architecture | Fresh implementation from verified frontend main; separate frontend/backend repos; retain legacy React; one new app, two shared packages |
| Package management | Bun Workspaces, one root lockfile, explicit dependencies, isolated linker |
| Framework | Svelte 5, runes for new code |
| TypeScript | TypeScript 7 mandatory for new code; split type-checking strategy; no TS6 fallback |
| Build tooling | Vite+, compatibility gated |
| Code quality | Oxlint, Oxfmt, svelte-check; strict new code, regression-only legacy policy |
| Components | Native HTML first, Bits UI for complex behavior, shadcn-svelte selective reference/adaptation |
| CSS | Native CSS, semantic tokens, document-root themes, scoped component styling, minimal utilities |
| Application host | SvelteKit client-only initially; Laravel-only backend; Marketplace SSR deferred until justified |
| State | Svelte runes/context and URL state; TanStack Query for remote resources; no Redux/Zustand in new app |
| HTTP | Ky; Query owns bounded safe-read retries; no duplicate transport retries |
| Authentication | Sanctum cookie-based SPA sessions, contingent on backend and hosting readiness |
| Data contracts | Zod 4 runtime validation; separate wire and portable view contracts; host-owned REST mapping |
| Forms and tables | Native forms for simple interactions, TanStack Form for complex forms; TanStack Table V9 for advanced tables |
| Testing | Vite+ Vitest, Browser Mode, Playwright, MSW Node, axe, selective visual regression; real Laravel release gate |
| Observability | Grafana Faro approved SDK direction, subject to compatibility/privacy verification; sanitized telemetry, centralized errors and OpenTelemetry correlation where supported; production receiver readiness separately approved |
| CI | One GitHub Actions workflow initially; frozen dependencies, quality, tests and build; defer elaborate deployment infrastructure |
| Git and releases | GitHub Flow, descriptive branches, risk-based review, user-authorized merges, simple version tags |

## 3. Architectural boundaries

```text
Browser
  SvelteKit application host (apps/web)
    Routing, layouts, navigation, session, theme selection
    Query orchestration, Ky, API mapping, telemetry
          |                         |
          v                         v
    packages/views             packages/contracts
    Portable Svelte UI         Framework-neutral schemas/types
          |                         ^
          +--- view contracts ------+

  apps/web -> Laravel REST API -> authoritative domain services -> database

Future: Laravel/Inertia page adapters -> same portable views and view contracts
        Selected JSON resource queries may remain where justified.
```

Dependency direction: application host may depend on views and contracts. Views may consume public view contracts, but must not import the host, REST wire types as presentation props, Ky, TanStack Query, application routing, authentication stores, Inertia adapters or browser storage. Contracts must not depend on Svelte, SvelteKit, browser APIs, HTTP transport or application code. Legacy React remains independent; do not make it consume the new packages simply to force reuse.

Portable views accept JSON-safe data, explicit loading/error/pending states, permission flags and callbacks or snippets. Callback functions are created by the host, never serialized as server page props. UI-specific state, TanStack Form field management and TanStack Table presentation behavior may live in views; submission, remote data ownership and session transitions remain host responsibilities. Browser APIs needed for legitimate DOM behavior are allowed with SSR-safe lifecycle handling. Avoid shared mutable user state at module scope and speculative REST/Inertia adapter frameworks.

## 4. Repository layout

Illustrative target structure; exact entry points are finalized against the selected toolchain and actual main tree.

```text
HRS_Frontend/
├── apps/
│   ├── legacy/                    # Existing React; independent tools/tests
│   └── web/
│       ├── src/
│       │   ├── routes/
│       │   │   ├── +layout.ts      # ssr = false initially
│       │   │   ├── +error.svelte
│       │   │   ├── (marketplace)/
│       │   │   ├── (auth)/
│       │   │   ├── (partner)/
│       │   │   └── (console)/
│       │   └── lib/
│       │       ├── api/
│       │       ├── mapping/
│       │       ├── queries/
│       │       ├── mutations/
│       │       ├── session/
│       │       ├── navigation/
│       │       └── observability/
│       ├── package.json
│       └── host configuration
├── packages/
│   ├── views/src/
│   │   ├── ui/
│   │   ├── styles/
│   │   ├── layouts/
│   │   ├── format/
│   │   ├── auth/
│   │   ├── marketplace/
│   │   ├── partner/
│   │   └── console/
│   └── contracts/src/
│       ├── wire/
│       ├── view/
│       └── common/
├── design/prototypes/stayfinder-v3.1.html
├── tests/
│   ├── fixtures/{wire,view,builders}/
│   ├── mocks/
│   ├── e2e/
│   ├── full-stack/
│   ├── visual/
│   ├── ssr/
│   └── support/
├── docs/
│   ├── architecture.md
│   ├── components.md
│   ├── accessibility.md
│   └── testing/
├── .github/workflows/ci.yml
├── AGENTS.md
├── package.json
└── bun.lock
```

Colocate focused tests with implementation. Keep shared browser infrastructure and application journeys under root tests. Do not create additional packages for tokens, icons, utilities or testing until independent consumers justify them.

### 4.1 Dependency ownership and enforcement

| Dependency or responsibility | Owner |
|---|---|
| Bun lockfile, workspace orchestration | Root |
| Vite+, Oxlint, Oxfmt, TS7, svelte-check, content mapper | Root/shared engineering tooling; verify workspace-local resolution |
| SvelteKit and deployment adapter | apps/web |
| Svelte runtime | apps/web; compatible peer dependency in views |
| Svelte Vite plugin | Owning application or test configuration |
| Bits UI, internationalized date | packages/views |
| TanStack Svelte Form and Table | packages/views where imported |
| TanStack Svelte Query, Ky, Faro | apps/web |
| Zod | packages/contracts and every workspace directly importing it |
| Wire-to-view mapping | apps/web |
| Browser provider/rendering helper | Owning test configuration/workspace |
| Playwright Test, MSW 3 | Shared/new application testing infrastructure |
| React dependencies, TS5 compiler, Vitest 2, jsdom, MSW 2 | apps/legacy |

Declare every directly imported dependency in its owning manifest, including query-core if directly imported; never rely on transitive availability. Use explicit contracts exports (`@stayfinder/contracts/view`, `/wire`, `/common`) rather than a barrel mixing wire and view contracts. Keep common narrow. Test restrictions against host imports, wire imports in views, REST/Query imports in views, browser/framework dependencies in contracts, undeclared dependencies, and unauthorized cross-experience imports. A fresh frozen isolated install and independent checks must prove these boundaries even where a forbidden package is installed elsewhere. Add directories and dependencies only when needed by authorized scope.

## 5. Baseline and legacy coexistence

- Verify the current frontend `main` commit/tree, open PRs and deployment configuration before branching. Reviews referenced frontend `e4342204ee9e1ed6e161df3a729ddaca7da5de51`; it is historical evidence, not a claim about current main.
- Start fresh from main, not from the old CSS/toolchain migration stack. Preserve old branches as reference material; do not close, merge, delete, reset or cherry-pick them automatically.
- Independently inspect the reported walk-in fix (`3833f3b` abbreviated commit from Claude's report), establish its ancestry, changed files, actual defect, regression evidence and dependencies. If valid and self-contained, propose a bounded corrective PR against current main; obtain approval before integrating. If not portable, report and propose an isolated reimplementation. Do not pull in unrelated CSS/tooling changes.
- Record existing React routes, role permissions, supported journeys, baseline tests, build and deployment behavior before moving it to `apps/legacy`. Check workflow paths, Docker/hosting paths, environment and base URL configuration. Preserve legacy styling, existing compiler/test versions and required fixes. No broad modernization or lint cleanup of legacy code.
- Preserve production URLs and user-visible capabilities; use explicit route ownership for coexistence. Cross-app links must cause the appropriate full navigation. Verify deep links, refresh and role routing; never assume the host fallback routes can distinguish legacy and new paths without a deployment rule.
- Move one coherent experience or route group at a time. Keep rollback possible until cutover evidence is complete. Retire legacy React only after explicit approval and parity/operational verification.

### 5.1 Legacy relocation gate

Before relocating React, establish the actual production installation/build/serving mechanism and classify it as active/working, active with existing defects, historical/unused, or externally configured. The review reports an npm lockfile, Dockerfile using `npm ci`, copying `/app/build`, and referring to `nginx/default.conf` not found in the reviewed repository; Vite output was not explicitly set to `build`. These are investigation leads, not verified active deployment failures. Do not change paths until baseline limitations and proposed resolution are approved if reproduction is impossible.

Record resolved legacy dependency versions, compiler/test runner, working directory, deployment command, build output, asset/base paths, environment loading, Tailwind source discovery and serving configuration. Run legacy regression tests/build before and after relocation, investigate CSS/asset differences, and reproduce production-equivalent serving where possible. Distinguish existing defects from introduced regressions. The root Bun lockfile is the target only after dependency and deployment parity is established; preserve the original npm lockfile as baseline evidence, and do not silently remove a lockfile still needed by an active deployment. Any transitional exception requires explicit approval.

The final reviewer reports `3833f3b4b9262762e9d63ae323cc5de13f547de7` is one commit ahead and zero behind reviewed frontend main `e4342204ee9e1ed6e161df3a729ddaca7da5de51`, modifying four receptionist files (API, ReservationsTable, reservationGuestContact helper and test). Reverify current ancestry/diff and actual regression behavior; the reported identity is not correctness evidence or merge authorization.

## 6. Application host, navigation and rendering

SvelteKit is the approved host. Initially use client-only rendering (`ssr = false` at the appropriate root) and static SPA deployment as a candidate, subject to actual host verification. Use file-based routing, layouts, route groups, route errors and navigation lifecycle. Keep existing URLs; route groups do not authorize URL changes. Marketplace is public/customer, Partner encompasses receptionist/manager/hotel admin, and Console is superadmin. Confirm exact legacy route inventory and authorization contracts.

**SvelteKit is not a second backend.** Prohibit server endpoints, server form actions, remote functions, server hooks and server-side business logic; no direct DB access. Ban host imports from portable views. Initially disallow `+page.server.*`, `+layout.server.*`, `+server.*`, remote-function modules and server hooks by policy and appropriate checks; refine enforcement against actual framework conventions. Universal loaders may coordinate routing and page preparation, not duplicate the remote resource cache. TanStack Query owns resource fetching, cancellation, invalidation and retry where adopted. Do not fetch the same resource independently in a loader and a query. Use typed route resolution and local-only return paths; prevent open redirects.

Client guards are UX only. Verify layout guards re-evaluate as needed on child navigation and session changes. Page loads may run before a layout guard completes; Laravel must independently enforce authorization. Do not rely on a UI guard to prevent data disclosure.

**SSR:** defer until SEO, link previews, or public launch requirements justify it. At that gate, assess indexability, metadata, proper 404 status, freshness, deployment/runtime cost and public REST availability. If enabled, start with public Marketplace pages; private Partner/Console/customer routes remain client-rendered unless separately justified. Preserve public-only server data, per-request isolation, safe hydration and consistent API routing. No prerendering of dynamic hotel pricing without a defined freshness strategy. Do not introduce server-side business logic to enable SSR. If SSR becomes necessary, explicitly review the current prohibition on server-only SvelteKit features rather than quietly bypass it. Inertia SSR is separately validated later.

### 6.1 Early route ownership and serving feasibility

Before coexistence acceptance, record an explicit route ownership map for each migration stage and prove it with minimal production-like serving. Final hosting vendor, Docker/registry and deployment automation remain deferred.

| URL family (verify exact paths) | Ownership rule |
|---|---|
| `/`, public hotels and customer pages | Legacy until explicitly approved route transition |
| `/super-admin/*` | Console owner according to approved rollout |
| `/admin/*`, `/manager/*`, `/receptionist/*` | Partner owner according to approved rollout |
| Login, registration, verification and password recovery | Explicit single owner per URL; see section 11 |
| Google OAuth callback and payment return | Explicit owner per route and compatible backend redirect configuration |
| `/api/*`, `/sanctum/*`, Laravel auth endpoints | Laravel, without SPA fallback interception |
| Static assets | Application-specific paths and owner |
| Unknown URLs | Document selected fallback and HTTP status behavior |

Verify direct navigation, refresh, cross-app full navigation, browser history, redirects, asset loading, callback routing, API/auth endpoint access and unknown URLs. A static SPA can render a not-found screen with HTTP 200; do not claim an HTTP 404 or SEO parity without verification. Confirm same-origin or otherwise supported Sanctum topology early. Prohibit application-authored SvelteKit backend features; do not ban generated artifacts, framework tooling or legitimate rendering configuration indiscriminately.

Initial host gate: production CSR build and actual static serving/browser execution. Portable view gate: a focused server-rendering/hydration fixture, not a second production SSR application. Real SvelteKit SSR isolation, public data loading and hydration are required only when SSR is activated; Inertia SSR belongs to the future integration gate.

## 7. Engineering toolchain and compatibility

- One root Bun lockfile; explicit `workspace:*` dependencies; pin Bun; frozen installs in CI; isolated linker initially. Keep each package's direct dependencies declared; one compatible Svelte runtime across web/views. Use Node for tooling/SSR where verified; Bun package management does not imply all runtime processes use Bun.
- New Svelte uses `$props`, `$state`, `$derived`, deliberate `$bindable`, callback props, snippets and native event properties. Use `$effect` for necessary side effects, not duplicated derived state. No unexplained `any`, broad suppressions or legacy reactive syntax in new code.
- Strict TypeScript 7 and Svelte diagnostics. `contentMappers` is top-level in mapper-enabled Svelte configs. Use `tsc --noEmit` for framework-neutral contracts and `svelte-check` independently for web and views; include tests and configuration in appropriate checks. Legacy uses its existing checker. Do not declare raw workspace-wide `tsc` parity: the review found external-code flag and Bits UI module-resolution issues. Do not work around them with TS6 or broad diagnostic suppression.
- Vite+ integrated Vitest; match browser provider to its Vitest version; match Playwright packages. Oxlint and Oxfmt for source quality and formatting. Explicitly enforce import boundaries and meaningful warnings/errors in new code; legacy regression-only checks without unnecessary reformatting. Scope lint paths/exclusions so generated and dependency files are not traversed while source, config and tests remain checked.
- Verify development server, build, package exports, type checking, intentional failure probes, SSR execution/hydration where applicable, and dependency resolution in the real workspace. Upgrades are coordinated and reviewed, not automatic.

Combined workspace qualification is mandatory: clean frozen isolated install; legacy's own compiler, tests and production build; SvelteKit dev server, generated types/config and route resolution, CSR production build and production-like static serving; TS7 content mapper and independent contracts/views/web checks; Browser Mode with the actual SvelteKit configuration; Vite+ resolution from intended working directories; exports and deliberate failure probes. Use representative imports and a minimal fixture, not the entire product dependency graph at once. Do not treat separate plain-Svelte and SvelteKit experiments as proof of the combined configuration.

### 7.1 Reported compatibility reference versions (not a final lockfile)

| Package/group | Reported tested version |
|---|---|
| Node / Bun | 24.22.3 / 1.5.0 (Codex); routing trial Bun 1.4.5 |
| Svelte / SvelteKit | 5.63.0 / 3.7.0 (Kit routing trial) |
| TypeScript / svelte-check / content mapper | 7.1.2 / 4.8.2 / 0.2.2 |
| Vite+ / Vite / Vite+ core / Svelte Vite plugin | 1.12.0 / 8.4.5 / 8.4.5000 / 7.4.0 |
| Oxlint / Oxfmt | 1.99.0 / 0.84.0 |
| Bits UI / internationalized date | 2.24.3 / 3.12.4 |
| TanStack Svelte Query / Query core | 6.4.14 / 5.108.11 |
| TanStack Svelte Form / Table | 1.33.6 / 9.3.8 |
| Ky / Zod | 2.3.0 / 4.6.7 |
| Vitest / browser provider / Svelte renderer | 5.1.2 / 5.1.2 / 3.1.0 |
| Playwright / Playwright Test | 1.66.1 / 1.66.1 |
| MSW / axe-core | 3.0.13 / 4.14.1 |

These are supplied independent-review measurements, not independently reproduced here or asserted to be latest releases. Verify availability, peer dependencies, API changes and security status before pinning. Codex tested the application libraries together in plain Svelte, not the final SvelteKit workspace; Claude tested SvelteKit separately. Combined compatibility remains an implementation gate. Do not assume old API examples match the reported major versions (including Ky, MSW, TanStack Table and SvelteKit).

## 8. Design system and components

V3.1 is the design reference, not production logic. Preserve the original prototype under design references when its exact file is available and verified. Do not port its hash router, local-storage data, HTML string rendering or calculated business outcomes. Implement missing auth, verification, recovery and other required screens from verified existing journeys. Accessible interaction and accurate state are more important than reproducing prototype bugs pixel-for-pixel.

Use native controls for Button, Input, Textarea, Label, Checkbox, radio groups, simple Select/date fields, Card, Badge, Alert, progress, links and semantic tables. Bits UI handles complex dialogs/alert dialogs, sheets, popovers, menus, searchable selects, tabs and calendar interactions as justified. Consult shadcn-svelte for useful composition patterns; copying/adapting source is an exception with documented benefit, provenance/license and review. No default CLI acquisition or Tailwind conversion pipeline. No Tailwind, Tailwind Variants, Tailwind Merge, CSS-in-JS or generic wrapper library in new code absent a new approved requirement.

Use separate calendar interactions: native date fields for simple search/reporting; Bits UI RangeCalendar for hotel stay selection; dedicated semantic inventory table; richer DatePicker/DateRangePicker only where justified. A generic Calendar owns grid interaction; StayDateRange owns booking-specific presentation and advisory constraints. Laravel owns actual availability and allocation. A stay `[check-in, check-out)` excludes the checkout night: a blocked departure night can still allow checkout; a blocked occupied night cannot. Validate date inputs, property-local boundaries, minimum stay and stale availability; server revalidates all booking operations.

### 8.1 CSS policy

Semantic custom properties for surfaces, text, borders, brand, feedback and focus; shared scales for spacing, typography, radius, motion and elevation. Prefer semantic names over palette or excessive component-specific names. Exact token vocabulary is an implementation refinement. Central themes:

| Experience | V3.1 light brand | V3.1 dark brand |
|---|---|---|
| Marketplace | `#126C71` | `#86C8CF` |
| Partner | `#345FA8` | `#94BAFA` |
| Console | `#6553A5` | `#C2B1FF` |

Set `data-experience` and `data-theme` on the document root so portals inherit active colors. Application host owns selection and persistence; views owns definitions. Define dependent tokens at the correct scope. Use component-owned scoped CSS; explicit narrow global classes for Bits UI generated/portaled elements. Avoid generic global state selectors, arbitrary colors, routine `!important` and utility proliferation. Support reduced motion, focus visibility, contrast, zoom, touch and responsive layout. Use native grid/flex/logical properties; cascade layers and container queries are approved refinements subject to browser and cascade verification, not requirements to force into every component. Explicitly account for unlayered declarations when using layers.

Build a small internal development component gallery; no separate component platform initially. Test all six experience/theme combinations and actual portal inheritance. Do not build a complete library before representative product screens establish real needs.

## 9. Client and server state

Use Svelte runes for local/derived state, context for scoped shared UI and session state, and URL search parameters for shareable filters, sort and pagination. Persist only appropriate non-sensitive preferences. Do not add Redux, Zustand or a parallel global state library. Ordinary Svelte stores remain available where specifically justified.

TanStack Query lives in the host and manages remote resource state. Define stable keys including relevant resource identity, filters, tenant/hotel scope and session scope where necessary. Cancel obsolete reads through the Query-provided AbortSignal and Ky; avoid showing stale data as current. Invalidation follows successful mutations and reconciled outcomes, not assumptions. Explicitly choose freshness, refetch and polling behavior for each resource. Avoid broad polling and default optimistic financial updates. A cache is not an inventory lock or authoritative ledger.

Use one data-loading owner per resource/workflow. SvelteKit loaders may coordinate route preparation and use the same query lifecycle where necessary, not maintain independent duplicate data. Future Inertia page props will replace page-oriented query ownership where appropriate; retain Query for genuinely independent JSON resources such as dynamic availability or payment-status polling. No parallel copies of the same resource without explicit synchronization and justification.

## 10. REST transport and error semantics

Ky is the thin host-owned HTTP transport. Normalize request headers, credentials, JSON/error parsing, abort signals and timeouts centrally. Use relative/same-origin endpoints where feasible; ensure CSRF and login endpoints outside `/api` are also routed correctly. Do not embed secrets in client configuration. Exact Ky API/configuration must be verified against the selected version; illustrative snippets from prior discussion are not a production API contract.

**Retry ownership is settled:** disable Ky automatic retries, including mutations. TanStack Query alone may retry eligible safe reads with bounded, error-aware policy and rate-limit guidance. Do not automatically retry auth/authorization, validation, conflicts or malformed successful responses. Disable automatic retries for booking, payment, refund and other non-idempotent mutations unless a separately verified backend idempotency protocol authorizes them. The testing experiment used the opposite read-retry arrangement; reproduce request-count and cancellation tests with the approved policy. Calls outside Query do not gain automatic retries by default.

| Condition | Behavior |
|---|---|
| 401 | Controlled session recovery; no replay of unsafe mutations |
| 403 | Access denied; do not automatically log out |
| 404 | Resource not found or approved concealment of unauthorized access |
| 409 | Explain conflict; invalidate/reconcile stale state |
| 419 | Controlled CSRF/session recovery; no automatic financial replay |
| 422 | Normalize field errors; preserve entered values |
| 429 | Respect bounded retry/rate-limit policy for safe reads |
| 5xx or network failure | Bounded safe-read recovery; uncertain mutation outcome where applicable |
| Invalid successful payload | Controlled contract error; no fabricated values or success |
| Aborted read | Suppress obsolete result; distinguish cancellation from service error |

A timeout or lost response after submission does not establish failure. Present pending/unknown outcomes, prevent duplicate initiation, reconcile with authoritative server state and communicate recovery. Cancellation of a browser request does not cancel a server transaction. Laravel owns price, currency, inventory, reservation and payment outcomes, refund eligibility and authorization.

### 10.1 Retry and reconciliation acceptance gates

Verify request counts for the approved policy: successful GET once; eligible transient read exactly the configured bounded attempts; persistent failure stops at the limit; 401/403/409/419/422 and malformed 2xx never ordinary-retried; cancelled queries stop retrying; booking/payment/refund POST each initiate once; non-Query calls have no implicit Ky retry; logout ends old-session retry sequences. Document refetch-on-focus/mount/reconnect, invalidation and polling separately from retries. Do not rely on defaults.

**Financial recovery contract (critical gate):** Before real payment initiation, recovery or refund integration, verify a backend-approved mechanism that identifies each consequential logical operation even if its first response is lost, retrieves authoritative outcome, distinguishes rejection from uncertainty, survives refresh/navigation and session expiry, and determines whether another initiation is safe without duplicate effects. The review reports current reservation intent responses contain `intent_id`, `checkout_url`, and `tx_ref`; a lost initial response may leave the client without the reference needed for status lookup. Do not assume a returned reference or invent an unsupported lookup/token exchange/idempotency protocol. Backend owner must approve the actual recovery protocol. Controlled UI uncertainty states may be implemented earlier, but real consequential operation integration/rollout is gated on the relevant verified contract.

Demonstrate response loss after successful processing, failure before processing, duplicate pending interaction, refresh during uncertainty, delayed confirmation, payment return lacking local reference, reconciliation after session restoration, and explicit rejection with permitted recovery. Use a real pinned backend and test payment providers or controlled provider simulations as applicable, never real funds.

## 11. Authentication, authorization and session privacy

Target first-party Sanctum SPA session authentication for the new browser application. Laravel manages the HttpOnly, Secure session cookie; use appropriate SameSite/domain settings, stateful-domain configuration, CORS if needed, CSRF cookie bootstrap and explicit `X-XSRF-TOKEN` handling for Ky. Same-origin deployment/proxy is preferred if feasible, not yet selected. Keep credentials out of JS-readable persistent storage. Do not introduce JWT. Retain existing token authentication for legacy and legitimate external clients during coexistence, without sharing token storage with new Svelte by default.

A host-owned session context distinguishes initializing, anonymous and authenticated states (with appropriate error/recovery handling). Load identity and permission flags from Laravel; restore session on refresh, handle expiration, invalidate server session on logout and verify session regeneration/revocation. Client guards only determine UI. Server policies protect every resource and operation, including tenant ownership, privileged operations and former staff access. Preserve existing Google sign-in and account/recovery capabilities; evaluate existing controllers, Fortify and Socialite integration on backend merits, not an automatic replacement.

At session identity change or logout, invalidate the old session scope, cancel outstanding private requests, clear or replace the QueryClient, remove private rendered state and prevent late callbacks from restoring old data. Tenant changes must not expose old tenant data. Do not persist query caches initially. Ensure per-request server cache isolation if SSR is later enabled. Test delayed old requests, identity switch, cookie invalidation, CSRF, authorization and real browser behavior.

**Backend readiness gate:** Codex reported reviewed backend `14c5fcf...` issued personal access tokens and did not find `statefulApi()` in bootstrap. This is evidence of an unresolved readiness dependency, not proof of current backend configuration. Frontend fixtures can support development, but real Sanctum session authentication must be demonstrated before integrated rollout. Do not disrupt ongoing backend security stabilization or change authentication without separately approved backend scope.

### 11.1 Shared authentication readiness and coexistence policy

Move shared login, identity restoration, logout, expiry, CSRF, permission loading, return-path validation and cross-app navigation into the REST Integration exit gate, before authenticated Console integration/rollout. Controlled identity fixtures can support Console development while real authentication is outstanding. Explicitly assign password recovery, verification, OAuth callback and shared auth URL ownership from verified journeys; customer registration/profile/booking account journeys remain Marketplace work.

**Proposed conservative coexistence default (owner approval required before rollout):** Legacy React keeps its bearer-token flow; new Svelte uses Sanctum sessions. Do not silently transfer credentials or infer shared identity. Separate sign-in is acceptable during migration if clearly communicated. A protected cross-app transition must resolve the destination's authenticated identity independently; if identity cannot be established or differs from the expected identity, withhold private content and require explicit identity confirmation or reauthentication before proceeding. Do not expose one application's cached private data to another. Logout is scoped to the current authentication mechanism unless verified backend-wide revocation is expressly approved; communicate that the other application may remain signed in and offer its own sign-out path. Define ownership of shared auth routes in the route map; no speculative token-to-session exchange. Final route/sign-in/logout UX and backend modifications require approved scope.

Before authenticated rollout, test navigation in both directions, anonymous/protected URLs, expiry during navigation, identities differing, logout in both apps, relevant multi-tab behavior, real Laravel cookies/CSRF and authorization. If the approved flow is not available, no authenticated production migration without a separately approved arrangement.

### 11.2 Identity, tenant and failure isolation tests

Authenticate employee A, load private hotel A data, start a delayed request, end session, authenticate employee B, resolve the delayed request and prove A's data cannot reappear. Cancel queries/retries, clear or replace the session cache, scope late mutation callbacks to the original identity, and remove private UI. On tenant changes, reset or scope queries, pending mutations, selections, pagination, filters, dialogs, form drafts and background refreshes. Coordinate simultaneous 401/419 responses into one controlled recovery path: no redirect loops, competing logout operations, repeated notifications or unsafe mutation replay. Verify actual server invalidation, regeneration and cookie attributes; clearing a local QueryClient alone is insufficient.

## 12. Contracts and validation

Zod 4 validates untrusted inputs at integration boundaries. REST JSON starts as unknown; parse using endpoint-specific wire schemas, map to stable view contracts, then pass to portable views. Infer wire types from schemas; avoid duplicated type definitions that drift. Shared common types/schemas cover dates, money and error structures where genuine reuse exists. Keep REST-specific mappers in `apps/web`. Presentation contracts may remain TypeScript-only internally; runtime-check untrusted boundary values as required, not every component prop repeatedly.

Validate API responses, forms, URL parameters, environment config and persisted preferences. Permit harmless additive fields where contract policy allows; reject missing required fields, invalid types, unknown critical statuses and impossible values. No silent coercion that hides defects. Use explicit optional/null semantics, validated date-only `YYYY-MM-DD` strings for stays and timezone-aware timestamps for events; avoid converting date-only values to UTC instants. Use exact decimal strings or integer minor units according to verified backend contract, always with currency. UI formatting is not authoritative financial arithmetic.

Contract evidence comes from sanitized actual Laravel responses tied to a known backend revision, independently authored negative fixtures and mapping tests. Do not generate all evidence from the same schemas being tested. Backend business validation remains mandatory. OpenAPI/code generation is deferred until backend contract ownership and need are agreed.

## 13. Forms and tables

Use native Svelte forms for simple interactions and TanStack Form for complex field arrays, conditional fields, cross-field/async validation and submission UX when needed. Integrate Zod; preserve semantic native controls and Bits UI accessibility. Form state may live in portable views; the host provides submit callbacks and maps Laravel validation outcomes. Use one owner for field/submission state; do not independently maintain TanStack Form and Inertia form state for the same workflow. Prevent duplicate pending submissions and retain user inputs on recoverable errors. No optimistic financial success.

Use semantic HTML tables for simple data, TanStack Table V9 for advanced behavior. Table components receive rows, pagination metadata, controlled sort/filter/selection state and callbacks, not direct REST dependencies. Server-side filtering/sorting/pagination for large operational data (reservations, transactions, audit logs, hotel directory); client processing for small bounded lists. Verify UI zero-based versus API one-based pagination, filter resets, stale requests, empty/last-page behavior, invalid metadata, accessible headers and responsive representations. Keep inventory calendar as purpose-built UI. Defer virtualization until measured need. Confirm V9 adapter APIs rather than copying V8 examples.

## 14. Testing architecture and release evidence

Use four execution environments: static checks, Node unit/integration, real browser, and full-stack Laravel. Each layer establishes distinct evidence, not redundant full journeys.

| Layer | Tools and responsibility |
|---|---|
| Static | TS7, svelte-check, Oxlint, Oxfmt; package and import boundaries |
| Unit/contract | Vite+ integrated Vitest, Zod; pure logic, schemas, formatting and mapping |
| HTTP/Query integration | Node Vitest + MSW 3; actual Ky/Query behavior, cancellation, retries, normalized errors |
| Portable component | Vitest Browser Mode + matching Playwright provider + vitest-browser-svelte; props/callbacks, native DOM and keyboard behavior |
| Frontend journeys | Playwright Test with controlled request interception; actual app navigation, failures and recovery |
| Full-stack | Playwright + pinned real Laravel + isolated deterministic test data; actual auth, API and authorized workflows |
| Visual | Selective Playwright screenshots with approved baselines and pinned environment |
| Accessibility | axe-core plus manual keyboard/assistive-tech checks; WCAG 2.2 AA target, not an automatic compliance claim |
| SSR | Executed production rendering/hydration smoke checks where supported; separate portability check as appropriate |

New app uses Node and real browser, not jsdom. Keep legacy Vitest/jsdom/MSW and compiler independent. Avoid standalone Vitest initially; match Vite+ and browser provider versions. Duplicate same-version Vitest instances observed with isolated linker are not by themselves reason to hoist. MSW is Node-only initially; Playwright owns controlled browser interception (block service workers in mocked journeys where needed). No overlapping mock systems. Real Laravel suites must not intercept the requests they claim to verify.

Type-check tests and config. The reported experiment required the current MSW option `onUnhandledFrame`, inlining the Svelte Query adapter for Node tests, and explicit SSR bundling of selected Svelte dependencies through `ssr.noExternal` to avoid unprocessed Svelte modules at runtime (distinct from Vitest dependency inlining). Verify exact requirements in final host configuration, not blindly copy. Retain deliberate failure checks for TS errors, forbidden imports, incorrect assertions, malformed responses, accessibility violations and visual changes. Run fault-injection qualification when establishing gates, upgrading affected tooling, changing enforcement configuration or investigating a gate escape; ordinary PRs run the normal positive and negative tests. Coordinate upgrades; demonstrate gates reject real defects.

Chromium primary; Firefox and WebKit extended checks before relevant releases, plus physical-device/manual assistive-tech verification of critical workflows. WebKit and assistive technologies were not exercised in supplied experiment. Use deterministic clock/data, semantic selectors, explicit readiness, independent browser contexts and fresh QueryClients. Avoid arbitrary sleeps. Default to no retries for tests; if diagnostic full-stack retries are later enabled, flakes remain visible and release-critical flakes fail. Capture sanitized reports/traces/screenshots; do not leak private data or reusable auth state.

### 14.1 Critical scenario register

Maintain links to actual tests, owning repository, environment and unverified dependencies, rather than arbitrary aggregate coverage targets. Examples of mandatory critical properties:

| Scenario | Frontend evidence | Authoritative backend evidence |
|---|---|---|
| Stay range / blocked checkout night | Valid selection, keyboard, date boundaries | Correct interval validation and occupancy |
| Stale availability / concurrent booking | Conflict recovery, no false confirmation | Atomic allocation and production-engine concurrency qualification |
| Changed price / expired hold | Refresh and clear recovery, no stale total | Authoritative quote, hold expiration and pricing |
| Walk-in / check-in / checkout | State presentation, validation, duplicate prevention | Valid transitions, authorized allocation and consistency |
| Payment or refund uncertainty | Pending/unknown outcome, safe reconciliation UX | Provider verification, idempotency, ledger and reconciliation |
| Duplicate submission | One pending action, correct state | Duplicate operation protection |
| Unauthorized refund / cross-tenant access | Appropriate access-denied response, no disclosure | Server policy and ownership tests |
| Session / CSRF / logout | Controlled recovery, no stale private data | Real cookies, session lifecycle, authorization |
| Malformed API response | Schema rejection and controlled fallback | Actual endpoint contract |
| Tables | Correct query parameters and presentation | Correct filtering/sorting/pagination and authorization |
| Dialog and range calendar | Keyboard focus, announcements and theme | Not a backend invariant |

A browser test using mock inventory cannot prove database locking. Real financial tests must use test providers or controlled provider simulations; never transact real funds. Backend transaction/concurrency qualification is a separate backend responsibility and must use appropriate production database engine semantics. Do not claim complete production readiness from frontend success or the synthetic compatibility experiments.

### 14.2 Visual and accessibility verification

V3.1 is a reference, not a pixel-perfect golden screenshot. Obtain human approval of production component baselines after behavior/accessibility review. Full 18-combination gallery (3 experiences × 2 themes × 3 viewport classes); representative screens in actual experience themes, plus targeted breakpoints. Start with relevant subsets, not a mandatory screenshot quota. Pin browser/OS/fonts/locale/viewport/clock and stabilize fixtures. Strict comparisons initially; any tolerance change requires evidence and approval. CI must not update or silently create baselines. Missing expected baselines must fail. Detect changed baselines independently of screenshot comparison; require recorded human approval for new or modified baselines and tolerance changes. Retain expected/actual/diff artifacts. Verify these controls during tooling qualification.

Automated axe plus keyboard/focus, screen-reader announcements, error association, responsive table semantics, zoom, reduced motion, portal inheritance and high-contrast checks. Manual checks on NVDA/Firefox or Chrome, VoiceOver/Safari and mobile assistive tech as appropriate. No assertion of full WCAG conformance from automated results alone.

## 15. Observability and error handling

Grafana Faro is the approved browser RUM/error telemetry SDK direction, subject to compatibility, privacy and operational verification. Production collection and receiver infrastructure require separate readiness approval. Host owns a small typed, vendor-contained telemetry module; portable views receive error/report callbacks where needed rather than importing the SDK. Normalize errors centrally; use Svelte boundaries for recoverable rendering failures and explicit async/handler error handling. Deduplicate error reporting across transport, Query, boundary and global capture. Expected 422s and ordinary user cancellation are not critical operational faults. Unexpected contract/runtime failures and repeated infrastructure errors deserve investigation. Avoid logging raw payloads.

Collect actionable browser errors, request durations/outcomes, release/environment tags, route/experience identifiers and Core Web Vitals. Define sampling, redaction and retention policy before production collection. Use correlation IDs and W3C trace context where supported; only propagate to trusted endpoints. Browser telemetry is untrusted diagnostics, never an authoritative financial audit trail. No passwords, cookies, tokens, identity documents, payment credentials or raw guest details; sanitize URLs, error messages and attributes. No session replay initially. Protect source maps and rate-limit public ingestion.

Pulse versus Nightwatch is a separate Laravel monitoring decision. Faro complements either by observing browser execution, including after Inertia. Laravel owns PHP/business telemetry; if SSR is enabled, the JavaScript SSR process requires its own server telemetry. Direct trace interoperability with Nightwatch, Faro receiver/backend, VictoriaLogs export and actual end-to-end OpenTelemetry instrumentation remain unverified. No decision to deploy Tempo, VictoriaMetrics, Alloy, collectors or a complete monitoring stack now. Build minimal instrumentation and defer collection infrastructure to operational readiness.

Before enabling telemetry collection, verify graceful failure when telemetry is unavailable, inspect actual outgoing payloads, redact sensitive data before transmission (including callback and payment-return URLs, route parameters, query keys and error objects), avoid raw guest/payment details, confirm route/release/environment attribution, deduplicate errors, restrict trace destinations, and approve sampling, retention and source-map access. Never export arbitrary Query keys or raw error objects wholesale. Component development does not depend on a deployed receiver.

## 16. Continuous integration, deployment and release

**CI-first, simple by design.** Initially one GitHub Actions workflow (`ci.yml`) with a small number of jobs for frozen Bun install, formatting/lint, independent package type checks, focused unit/integration/browser tests, production build and legacy regression. Run selected representative browser journeys and visual/accessibility checks according to affected scope; expand before release. Avoid making each check its own workflow. Prove required checks fail on injected violations. Use least-privilege workflow permissions, reviewed action pins, sensible caches and sanitized artifacts. Do not silently weaken gates or skip failures. Exact branch protection mechanisms depend on available GitHub capabilities.

Final deployment implementation is deferred until needed; legacy deployment qualification and minimal route/serving feasibility are early gates (sections 5 and 6). No mandatory GHCR, Docker orchestration, dedicated staging, automated promotion, Kubernetes or release platform now. Preserve working legacy deployment configuration. When deployment is needed, select hosting, reverse proxy/origin routing, environment-specific public runtime configuration, and real release checks. Prefer retaining an immutable verified artifact (e.g. compiled assets or image by digest) for reproducibility/rollback where feasible. This does not require a registry today. A frontend rollback must remain compatible with backend and database state. Production release requires actual pinned Laravel integration, verified credentials/config, critical scenario evidence and explicit authorization. Never blindly reverse financial data during rollback.

GitHub Flow: short-lived descriptive `feat/`, `fix/`, `refactor/`, `chore/`, `test/`, `perf/`, `docs/` or `spike/` branches from latest approved main. No permanent develop branch. Bounded PRs with scope, diff rationale, checks, risks and outstanding limitations. User-authorized merges only. Squash ordinary PRs; preserve commits when history has engineering value. Delete merged branches only under approved housekeeping policy. Use simple semantic version tags when releasing; no release automation yet.

Review is risk-based: basic review for docs, CI and visual review for styling, implementation review for ordinary features, independent engineering review for architecture and high-risk integration, independent security/financial/inventory review for relevant changes. Explicit user approval before dependency/architecture changes, weakening checks, deleting failing tests, introducing skips, altering visual baselines or tolerances, relaxing schemas, broad suppressions, scope expansion, merge or deployment.

### 16.1 Experience-specific production release gates

Implementation complete, integration verified and approved for rollout are distinct statuses. Controlled frontend tests can establish the first, actual pinned backend and infrastructure evidence establishes the second, and relevant authoritative guarantees plus owner authorization establish the third. A successful merge is not release authorization.

| Production slice | Required authoritative evidence before its rollout |
|---|---|
| Shared authentication | Session lifecycle, real cookies/CSRF, identity and tenant transitions, logout, private cache isolation, coexistence behavior |
| Console | Real authentication, administrative authorization, permission boundaries and sensitive-data handling |
| Partner | Tenant isolation, role authorization, room allocation, walk-in and check-in/out consistency, valid transitions, relevant concurrency qualification |
| Marketplace | Authoritative availability, quote/hold integrity, reservation creation, payment recovery and refund authorization; relevant inventory concurrency and financial guarantees |

Record each release's frontend/backend revision, schema/migrations, deterministic fixture/seed version, auth configuration, DB engine, provider simulation environment (where applicable), actual test results, known limitations and explicit owner approval. Backend repository owns backend test/seed utilities and authoritative invariants; cross-repo setup requires separately approved scope. The frontend owns browser integration and recovery checks. Final Stabilization consolidates evidence; no affected earlier rollout bypasses its own gates.

Every substantial PR/milestone records baseline SHA, scope, dependencies/backend revisions as relevant, actual commands/results, regression parity or approved differences, negative scenarios, limitations and required approval/review. Use existing PR descriptions and critical scenario register; no additional management platform.

## 17. Future Inertia integration

Defer until backend modernization and security/financial readiness permit. Keep separate repositories during REST phase; decide later whether/how to consolidate. Do not introduce a generic adapter framework now. Inertia controllers provide page data; thin Svelte page adapters create callbacks and normalize props for existing views. Laravel routing/web middleware replaces SvelteKit routing and SPA session orchestration where appropriate. Retain JSON transport/query integrations selectively; don't duplicate Inertia page-prop ownership. Keep native form behavior and TanStack Form where warranted; use Inertia form handling where better suited, with one owner per form.

| Retain substantially | Replace or reevaluate |
|---|---|
| Svelte views, CSS, Bits UI, native components | SvelteKit routes/loaders and navigation guards |
| Portable view contracts, useful Zod schemas | REST-only wire contracts/mapping for retired endpoints |
| Table presentation and reusable form UX | REST submission/session adapters |
| Component, accessibility, visual and user journey tests | Host-specific integration tests; add Inertia adapter tests |
| Browser telemetry and error semantics | Host initialization, trace/navigation hooks and SSR configuration |
| Selected resource queries and transport | Page-oriented queries superseded by Inertia props |

Independent integration experiment later must demonstrate server props, validation, submission, navigation, interactive overlays and SSR/hydration if needed. Normalize redirected validation props/error bags and pending states in the adapter rather than assuming REST 422. Representative portable views must run via thin Inertia adapters without shared host dependencies; necessary presentation changes must be identified, justified and independently tested. Do not claim present Svelte SSR experiments establish Laravel/Inertia compatibility.

## 18. Implementation roadmap

Use descriptive milestones and bounded PRs, not opaque checkpoint codes. A milestone can require multiple PRs; each starts from approved main and has an explicit scope, acceptance evidence and user-authorized integration. This is a proposed sequence, not authorization to execute all steps.

| Milestone | Work | Exit evidence |
|---|---|---|
| Architecture & Decisions | Consolidate approved policy; final independent consistency review | V1.1 qualifications accepted; deferred risks assigned to explicit gates; user authorizes next scope |
| Legacy Baseline & Walk-in Fix | Verify main and existing routes/build/tests/deployment; independently review `3833f3b` | Deployment baseline classified and reproduced or limitations explicitly resolved; regression evidence for fix and separate approved corrective PR or documented deferral; no unrelated stack integration |
| Repository Foundation | Establish workspace layout and relocate legacy with minimal behavioral change | Before/after legacy test/build/serving parity, paths/assets/CSS/lock resolution; isolated frozen install and declared dependencies; no unresolved relocation blocker |
| Engineering Toolchain | Pin compatible TS7/Vite+/SvelteKit/Bun and test stack; enforce scoped quality gates | Combined qualification in section 7 passes, including generated route types, Browser Mode, independent legacy/new checks, frozen install, static serving and deliberate failures; unresolved compatibility blockers stop dependent work |
| Application Foundation | SvelteKit CSR host, route/layout skeleton, error handling, theme selection, portable boundaries, development gallery | Route ownership map, production-like serving, deep links/refresh/history/404 semantics/assets/callbacks and cross-app navigation verified; no prohibited host features or imports |
| Design System | V3.1 tokens and core native components, Bits UI overlays and booking calendar foundation | Experience-theme and keyboard/portal checks; human-approved representative visuals; booking-range advisory semantics tested |
| REST Integration | Ky, Zod wire/view contracts, mapping, Query state, form/table integration, sanitized telemetry and session adapters | Retry and cancellation matrix, contract/unknown outcomes, private-state isolation verified; shared authentication readiness gate below; financial contract gates before real operations |
| Shared Authentication Readiness (REST exit gate, not a separate platform) | Shared sign-in/restore/logout/expiry/CSRF and approved coexistence semantics | Controlled tests permit feature development; actual Laravel session/authorization and cross-app identity tests required before authenticated rollout |
| Console | Administrative vertical slice and required Console routes | Controlled journeys and route parity; real auth, administrative permission and sensitive-data evidence before rollout |
| Partner | Reservations, front desk, room/inventory management, walk-in/check-in/out and reporting | Operational parity, table/filter behavior, keyboard/mobile and conflict recovery; actual role/tenant/transition/allocation and concurrency evidence before rollout |
| Marketplace | Search, details, booking, payment, customer account journeys | Correct date/quote/availability presentation, recovery contract verified before real consequential operations, route parity; evaluate SSR need; backend booking/payment/refund gates before rollout |
| Stabilization | Full critical scenario register, browser/visual/a11y review, pinned real Laravel integration | Real Sanctum/CSRF/tenant tests, verified backend financial/inventory readiness, production-like smoke checks and release blockers resolved |
| Production Cutover | Select simple hosting/deploy approach; preserve rollback path; approve release | Compatible artifact/revisions, production authorization, monitored recovery plan; legacy retirement separately approved |
| Future Inertia Integration | Separate adapter and rendering experiment, then migration plan | Independent compatibility/security review; representative views through thin adapters without host leakage, justified and tested presentation changes; new host release gate |

Console remains the first implementation pilot, Partner follows, Marketplace last because booking/payment/public rendering depend most heavily on backend readiness. Controlled feature development is not authenticated integration or production rollout. Per-experience gates in section 16 apply even before final Stabilization. Small representative design spikes may exercise all three experiences earlier to validate components; they are not a commitment to implement complete features out of sequence.

## 19. Open risks and deferred decisions

| Item | Gate / owner |
|---|---|
| Final integrated SvelteKit + TS7 + Vite+ + Bun 1.5.0 toolchain | Engineering Toolchain; combine separate experimental evidence; no TS6 fallback |
| Raw TS7 content mapper discrepancy / experimental checker support | Pin split checking and verify real failure detection; track upstream compatibility |
| Walk-in commit identity, scope and portability | Independent legacy baseline review; bounded corrective PR if approved |
| Legacy npm deployment and relocation | Legacy Baseline before move; classify and reproduce active deployment or approve resolution |
| Static fallback, route ownership and cross-app topology | Application Foundation; production-like serving before coexistence acceptance |
| Dual authentication identity/logout and shared URL ownership | REST/auth readiness; owner approves coexistence semantics and verifies real navigation before rollout |
| Lost-response financial operation recovery | Backend-approved recovery contract before real consequential financial integration and rollout |
| Existing API shapes and missing endpoint capabilities | REST Integration; pin compatible backend revisions; no fictitious production data |
| Sanctum browser cookies and CSRF readiness | Backend authentication gate; actual Laravel browser tests before integrated release |
| Inventory/financial correctness and tenant isolation | Backend independent security/financial gates and production DB qualification; frontend mocks insufficient |
| Combined Query/Ky retry policy | REST Integration; assert actual HTTP counts using approved Query-owned policy |
| V3.1 design and incomplete prototype journeys | Design System and feature milestones; preserve exact reference, fill gaps from verified product requirements |
| Browser support, WebKit, accessibility and visual environment | Toolchain/design/testing gates; manual verification and human-approved baselines |
| Faro ingestion, tracing, Pulse/Nightwatch integration | Observability readiness; no premature collector/metrics/tracing infrastructure |
| Public SSR and SEO | Revisit when Marketplace traffic/sharing/launch needs justify; no mandatory SSR today |
| Production hosting, reverse proxy, Docker, registry and CD | Deployment decision when needed; keep CI simple now |
| OpenAPI, virtualization, additional libraries | Adopt only with demonstrated need and explicit approval |
| Inertia adapter, repository consolidation, SSR | Separate future integration initiative |

## 20. Engineering and agent completion contract

Before implementation, record the exact scope, baseline revision and acceptance criteria. Use the smallest meaningful change. Preserve existing behavior and tests outside scope. No unapproved dependencies, refactors, branch merges, backend changes or infrastructure creation. Review high-risk code and tests independently. Report actual commands, results, failing checks, skipped/unverified areas, changed files and reasoning; distinguish observed evidence from assumptions. A green build alone is not correctness. A mock test is not backend verification. Never weaken quality gates, rewrite expected screenshots or tests merely to achieve green CI, or claim work was executed when it was not.

The final independent review returned APPROVE WITH QUALIFICATIONS. V1.1 addresses the document-level qualifications; implementation verification remains outstanding. Architecture selection approves direction, while an authorized implementation scope permits the relevant manifest/lockfile changes for already approved dependencies (no need to reconsider those choices repeatedly). New dependencies or scope expansion still require approval. Next bounded activity, after owner acceptance of V1.1 and authorization, is read-only Legacy Baseline & Walk-in Fix verification: inspect actual main, deployment configuration and the isolated fix; propose corrective action and test evidence before any relocation or integration. No repository edits, dependency installation into either project, branch creation, merge or deployment authorized by this document.

## Appendix A. Evidence and provenance

- User-approved frontend architecture decisions across the architecture discussion, culminating in approval of SvelteKit client-only, deferred Marketplace SSR and independently reviewing the walk-in fix.
- Codex: *StayFinder — Independent component architecture review* (supplied report). Reported equivalent Tailwind-free Bits UI and customized shadcn demonstrations (73.33 vs 74.61 kB gzip; both passed tested keyboard flows); direct Bits UI chosen for maintenance rather than a significant performance difference. Not a production code-size comparison.
- Codex: *StayFinder — Independent testing architecture review* (supplied report). Reported 8 Vitest, 13 Chromium and 12 Firefox passes; client/SSR build, hydration, split checks and deliberate failure probes. Synthetic plain-Svelte workspace; not a real Laravel test, not final SvelteKit integration, reverse read-retry ownership tested. Experimental archive was not independently executed here.
- Claude: *StayFinder routing and application host review*, 27 December 2026, supplied Markdown, especially verdict and routing trial (lines 5–100), boundaries/risks (lines 102–162). Reported SvelteKit 3.7.0 versus sv-router 0.20.0: about 15 KiB additional compressed JS per tested route, 79 versus 128 host source lines, improved built-in navigation behaviors. No device performance benchmark, actual Laravel sign-in or Bun 1.5.0 tested in routing experiment. Claude's localStorage recommendation is superseded by approved Sanctum sessions; custom loaders must not duplicate Query; prototype authority is V3.1, not V3.
- Earlier Claude workspace/architecture review and prior migration branches are historical reference material, not approved implementation baseline.

- Final independent architecture review, supplied 27 December 2026: APPROVE WITH QUALIFICATIONS, 15 findings; reports frontend main `e4342204ee9e1ed6e161df3a729ddaca7da5de51`, backend main `14c5fcf29005c411b56b96449f32b0d68c6f33ca`, and isolated walk-in commit ancestry. This revision incorporates the review but does not independently reverify the repository, experiments, or deployments.

## Appendix B. Qualification disposition

All findings are incorporated as document policy or explicit gates. **Recorded is not verified.** Owner acceptance and actual implementation evidence remain required.

| Review finding | Disposition / closure gate |
|---|---|
| Legacy npm deployment | §5.1, before relocation |
| Shared authentication sequencing | §11.1 and §18, REST exit gate |
| Dual-auth identity | §11.1, proposed default requires approval and real cross-app evidence |
| Early route topology | §6.1, before coexistence acceptance |
| Financial reconciliation (critical) | §10.1, backend-approved recovery before real consequential integration/rollout |
| Inventory/authorization release gates | §16.1, per affected rollout |
| Dependency ownership | §4.1, Repository Foundation |
| Combined toolchain | §7, Engineering Toolchain |
| SSR terminology | §14, corrected |
| Query-owned retry evidence | §10.1, REST Integration |
| Session/cache lifecycle | §11.2, authenticated rollout gate |
| CSR/SSR distinction | §6.1, staged rendering checks |
| Faro approval status | §2 and §15, collection readiness |
| CI/release evidence | §14 and §16.1, Toolchain/Stabilization and release gates |
| Inertia portability wording | §17 and §18, corrected |

No new framework, package, milestone platform or deployment system introduced. Shared Authentication Readiness is an exit gate inside REST Integration. The proposed coexistence default is a conservative clarification, not a user-approved new authentication protocol.

The document consolidates supplied review findings and user decisions. It is not an independent reproduction of the experiments, a fresh repository inspection, a dependency security audit or a claim of production readiness. Suggested directory names, milestones, compatibility pin candidates and enforcement mechanisms require validation during their respective stages. All approved decisions remain subject to explicit scope and review gates.
