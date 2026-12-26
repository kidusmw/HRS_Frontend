# AGENTS.md — StayFinder frontend

## Scope and source of truth

- This repository is the existing React/Vite frontend for StayFinder. Preserve supported routes, behavior, API contracts and accessibility.
- Read [STYLE.md](STYLE.md) before changing presentation code. It is the normative styling contract.
- Follow the current migration checkpoint. Do not introduce Svelte, Inertia, a package-manager change, TypeScript upgrade, new UI framework, backend changes, or a broad redesign during the CSS-only checkpoints. CSS-CP01-R02 explicitly permits TypeScript 7 adoption without changing compiler strictness or application behavior. CSS-CP01-R01 explicitly permits Vite+, Oxlint, Oxfmt and Bun package-manager adoption after the npm resolver failure, while preserving the runtime framework and application behavior.
- Future frontend targets are Svelte 5, TypeScript 7 (required), eventual Laravel/Inertia integration. TypeScript 7.1.2 is the project compiler in CSS-CP01-R02; Svelte remains a future requirement. Bun 1.5.0 is the candidate package manager and Vite+ 1.12.0 the candidate toolchain; Node 22.22.0 runs the tooling.

## Working rules

- Inspect existing components, tokens, tests and callers before editing. Reuse existing accessible behavior; do not replace Radix or other interaction primitives solely to remove utility classes.
- New or migrated styling follows native CSS and semantic tokens. Keep untouched Tailwind-based components operational until their checkpoint. Do not add Tailwind utilities to new styling except a documented temporary interoperability fix.
- Keep public/customer, hotel employee and platform administrator experiences distinct. Shared primitives may share behavior and semantic tokens, not unrelated layout or navigation.
- Preserve loading, empty, error, disabled, focus, dark-mode and responsive states. Keep permissions and financial/inventory validation on the backend; CSS and UI guards are not security boundaries.
- Never introduce mock production behavior or modify request contracts as part of styling work.

## Review and evidence

- Work on a dedicated branch with focused commits and a reviewable PR; no direct changes to main or automatic merge without authorization.
- Establish baseline results before converting a slice. Use the committed lockfile and pinned package manager. After R01 approval, use bun install --frozen-lockfile and do not recreate package-lock.json. Run applicable repository scripts for clean installation, lint, formatting, type checking, build and non-watch tests. During CSS-CP01-R01 compare legacy and native tooling diagnostics. Run bun run lint, bun run format:check, bun run typecheck, bun run build and bun run test run. Do not use automatic lint fixes or repo-wide formatting in unrelated changes; do not suppress errors to make CI green.
- Record failures honestly; distinguish pre-existing failures from regressions. Capture representative desktop/mobile and light/dark screenshots before and after the slice, verify keyboard/focus behavior, and report CSS/JS asset sizes when available.
- Do not claim checks passed unless executed. If the environment cannot run a check, record it as unverified. See STYLE.md for cutover requirements.
