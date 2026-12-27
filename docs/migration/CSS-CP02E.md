# CSS-CP02E — Native shadcn overlay pilot

Base: `52f3fd2f1a66c7c2697101007784ee257669e056` (CSS-CP02D). Status: candidate; no merge or production cutover.

## Scope

Continue the existing shadcn-style React/Radix component migration in a bounded batch: Popover and Tooltip. Extract static visual declarations to native CSS modules in the components layer; preserve Radix portals, state, placement, exports, event contracts and caller className overrides. Keep animation utilities, tooltip arrow transforms and popover shadow/outline utilities during interoperability. These two components are partial migrations, not Tailwind-free.

The corrected V3.1 design prototype was produced separately from the repository and must be added as a reviewed design reference before any visual redesign. Its original V3 file remains unchanged. The prototype uses different experience colors in dark mode and corrects local search-field contrast. Do not globally replace the existing React theme in this parity slice.

For the future Svelte workspace, use native HTML/CSS for simple primitives and Bits UI with shadcn-svelte composition as reference for complex accessible behavior. Do not install Bits UI into React or replace Radix during this slice. REST-first development, portable views and future Inertia remain separate architecture checkpoints.

## Evidence required

- Frozen install, existing native lint regression gate, formatting, typecheck, build and unit tests.
- Baseline/candidate Chromium fixture: 390px and 1440px; light/dark; default and caller width/padding overrides; Escape dismissal, popover focus restoration and no browser errors.
- Keep CSS-CP02D frozen. Review any differences before merge. Full-page, cross-browser, portal theme boundaries and production deployment are not verified by the fixture.
