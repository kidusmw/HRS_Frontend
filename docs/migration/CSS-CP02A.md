# CSS-CP02A — Native Skeleton and Separator

Base: R04 commit 33c794a648cf104463772a286e2bd03037e6b9fc. Status: implementation candidate.

## Scope

Convert Skeleton and Separator only to colocated native CSS Modules. Existing public props, data-slot, Radix orientation/decorative behavior, className composition and event forwarding are unchanged. Preserve theme values and existing callers by declaring defaults in the components layer, before Tailwind utilities. Plain width/height utilities now override Separator orientation dimensions, unlike the previous orientation-qualified Tailwind defaults. The pinned caller audit found 81 Skeleton and 10 Separator JSX references; no Separator caller uses plain width/height overrides. This deliberate extension-point change is tested separately rather than represented as identical styling. The layer-order declaration makes that relationship explicit even when a component stylesheet is loaded first.

The skeleton keeps the existing two-second pulse with equivalent timing; reduced-motion users now receive a static placeholder (intentional accessibility improvement). Separator keeps the one-pixel default dimensions and flex-shrink behavior. Existing theme variable names remain compatible; no new global variables, dependencies or Tailwind removal. Other primitives remain untouched.

## Validation

- Run caller inventory on the pinned baseline, including JSX class overrides.
- Compare actual Chromium computed styles for baseline and candidate, light and dark, desktop and mobile, including existing absolute-positioned and margin Separator callers. Capture screenshots; verify reduced motion and intentional plain sizing overrides separately.
- Preserve DOM contract via Vitest tests. Existing lint gate must accept no new diagnostics; all prior tests and production build must pass.
- Browser fixture uses isolated temporary Playwright tooling, not an application dependency. It is not live backend or whole-page visual validation. Other browser engines, full workflows, accessibility review and independent approval remain outstanding.

Rollback: revert this slice; no API, data or deployment changes.
