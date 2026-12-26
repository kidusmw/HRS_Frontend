# CSS-CP01-R01 — Native tooling candidate

## Scope

Bun 1.5.0, Node 22.22.0, Vite+ 1.12.0, bundled Vite core 8.4.5000, Vitest 5.1.2, integrated Oxlint and Oxfmt. React, Tailwind, runtime dependency ranges and TypeScript 5.9 remain in place; TypeScript 7 is a required subsequent checkpoint. No business logic changes. The prior native CSS rename is byte-identical.

## Preview evidence

- [Two failed npm previews](https://github.com/kidusmw/HRS_Frontend/actions/runs/51969653765): npm resolver edgesOut exception before migration.
- [Successful Bun migration preview](https://github.com/kidusmw/HRS_Frontend/actions/runs/51973083154): Bun 1.5.0 imported npm lock, Vitest 4.1.12 prerequisite tests 14/14 and build passed; Vite+ migration succeeded, frozen install (on preview worktree), TypeScript check, production build and 14/14 tests passed.
- Native lint: 166 errors and 151 warnings. Legacy CSS-CP01 baseline: 166 errors and 14 warnings; counts are not a proof of rule equivalence. Formatter reports 172 files. Do not weaken rules or suppress errors to make CI green.
- Vite+ mapped ESLint rules, with no-dupe-args and no-octal reported superseded by strict mode. The generated browser globals and lint rules are retained for review. Existing suppression comments are migrated to the corresponding native rule namespace; no new suppressions.
- Bun reported skipped build scripts for @swc/core and @tailwindcss/oxide; do not approve lifecycle scripts without reviewing them. Fresh clean install/build is a required gate.
- React SWC plugin emitted deprecated esbuild-option warning; evaluate modern React plugin separately. Vite+ generated Vitest compatibility setting clearMocks:false; preserve until separately validated.
- Preview Vite production bundling reported 7.13s before Vite+ and 829ms after; these are one-run bundling times, not controlled benchmarks. Reported Vite+ output ~81.14 kB CSS (14.17 kB gzip), ~1,741.12 kB JS (494.34 kB gzip). Chunk size warning remains.

## Candidate changes

Generated manifest and lock, Vite+ configuration and TypeScript configuration imported from successful preview. Scripts added for explicit lint, format and type gates; only existing suppression comments and test imports are changed in application source, avoiding migrator incidental reformatting. README, AGENTS.md, STYLE.md, CI and Docker build commands updated for Bun. Docker output corrected to Vite dist; existing external Nginx configuration reference is unchanged and container deployment remains unverified.

## Exit gate

Clean frozen CI install, type check, production build and tests must pass on the committed candidate. Lint/format failures must be addressed or independently dispositioned, not silently bypassed. Browser visual parity, dependency audit, production container and performance measurements remain open. Hold merge and subsequent CSS conversion until review. TypeScript 7 remains non-negotiable for the later Svelte target.
