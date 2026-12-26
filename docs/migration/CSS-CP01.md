# CSS-CP01 — Native CSS foundation

Status: implementation candidate; verification pending. Base: `17d57d4bff40e29eb2f52e94d02ea3013f597f51` (CSS-CP00). This checkpoint does not authorize redesign, dependency changes or component conversion.

## Implemented slice

- `src/index.css` remains the only stylesheet entry point, with Tailwind and tw-animate-css imports first, followed by the extracted files.
- `src/styles/tailwind-bridge.css`: unchanged Tailwind-specific dark variant and inline theme aliases.
- `src/styles/tokens.css`: existing unlayered light/dark native custom properties, 53 declarations across both scopes. Values and selectors are unchanged.
- `src/styles/base.css`: unchanged layered base rules and chart token declarations. Chart tokens remain here temporarily to preserve their existing cascade placement; `@apply` remains during coexistence.
- No component, route, JavaScript, Vite configuration, package or lockfile changes in this slice. Experience-specific themes and utilities are deferred until actual consumers exist; no unused theme files or new global styling are introduced.

## Evidence and limitations

Static extraction check: expanding the three local imports in source order reproduces the original stylesheet after whitespace normalization. This verifies that no declaration, selector or ordering was intentionally changed; it does not prove compiled or browser parity.

The execution environment could not resolve github.com when attempting a local Git read, so a clean checkout and npm execution were not possible there. The existing repository has Vitest with jsdom and at least one receptionist hook test. No browser test suite or CI workflow was present in the inspected baseline tree.

| Check                                              | Status                                  |
| -------------------------------------------------- | --------------------------------------- |
| Source reconstruction                              | Passed (whitespace-normalized equality) |
| npm ci, lint, build, non-watch tests               | Not yet verified                        |
| Raw and gzip asset sizes                           | Not yet measured                        |
| Browser light/dark, responsive and keyboard parity | Not yet verified                        |
| Accessibility and performance                      | Not yet verified                        |

## Validation before approval

Run the same Node/npm versions on baseline and candidate, using the committed package-lock.json:

```sh
npm ci
npm run lint
npm run build
npm run test -- --run
```

Compare raw and gzip CSS/JS sizes and emitted CSS; inspect any differences rather than assuming identical output. Record pre-existing baseline failures separately. Capture desktop (1440px) and mobile (390px) screenshots of marketplace, hotel detail, checkout/payment return and representative protected workspaces using authorized test accounts or fixtures. Repeat in light and dark; check dialogs/portals, focus-visible, keyboard navigation, overflow and reduced motion. Proposed validation browsers: current Chromium, Firefox and WebKit/Safari on desktop and mobile viewports. Actual supported minimum browser versions must be confirmed against existing dependencies and product requirements; this change does not expand or narrow support intentionally.

## Rollback

Revert the extraction commit to restore the single original stylesheet. No schema, data, route or deployment migration is involved. Keep Tailwind and all current dependencies until CSS-CP05. Do not advance to component conversion until baseline/candidate evidence and independent review are recorded.
