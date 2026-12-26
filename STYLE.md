# STYLE.md — Native-first styling contract

Status: proposed CSS-CP00 foundation for review. This contract governs new and explicitly migrated styles; existing Tailwind styles remain supported until cutover.

## Goals and non-goals

Use standards-based CSS, semantic custom properties, local component ownership and reusable accessible primitives. Make styling portable to Svelte scoped styles later. The CSS migration preserves existing UX and functionality by default; the approved marketplace/partner/console redesign is separate work, not blanket permission to change flows. Do not change React, routing, API/auth, package management or backend contracts during these checkpoints. CSS-CP01-R01 is a separately authorized build/lint/format tooling migration. Bun is the candidate package manager after npm resolver failures; Node remains the tooling runtime. No framework or application-runtime migration.

## Ownership and structure

- Current baseline: src/index.css imports Tailwind and tw-animate-css and defines light/dark semantic OKLCH variables; src/components/ui contains Tailwind/shadcn/Radix primitives; src/lib/utils.ts uses clsx and tailwind-merge.
- Foundation (CSS-CP01): src/styles/theme.css, base.css, utilities.css and experience-specific theme files. Keep the existing CSS entry point as the composition root during React migration.
- In React, use colocated *.module.css for component styles and normal class names mapped via the imported module. In Svelte, use component-scoped <style> blocks with the same tokens and public component API. Do not create a new global class per component.
- Global CSS is reserved for reset/base, tokens, theme scopes, small documented utilities and explicitly required portal styling. Use cascade layers deliberately; account for unlayered rules overriding layered rules. Verify interaction with Tailwind preflight and utility ordering before moving styles between layers.
- Prefer composition, variants and data attributes to repeated declarations; preserve exported APIs, refs, asChild behavior, className extension points and data-state attributes. Audit existing utility-class overrides before converting shared primitives. Do not assume CSS Modules and tailwind-merge resolve conflicts.

## Theme variables and naming

- `theme.css` owns the current light/dark semantic custom properties. Use `theme.css` rather than a generic `tokens.css` filename; introduce separate `spacing.css`, `typography.css` or experience theme files only when there is a real consumer.
- New names should communicate CSS purpose: `--surface-page`, `--surface-raised`, `--text-primary`, `--text-muted`, `--action-primary-bg`, `--action-primary-text`, `--border-default`, `--focus-ring`, `--space-*`, `--radius-*`, `--motion-*`. These are naming conventions, not a second set of variables to add now. Keep existing variable names until each consumer and Tailwind alias can be migrated safely.

- Retain existing semantic values initially, including --background, --foreground, --primary, --primary-foreground, --border, --ring, --radius and chart/sidebar tokens. Introduce aliases or additional tokens only when needed; avoid parallel sources of truth.
- Define semantic roles for surfaces, text, borders, accent, focus, success/warning/error, spacing, typography, sizing, radii, elevation, motion and stacking. Prefer semantic tokens over palette values. Raw colors and shared design values belong in token definitions; component-specific geometry is permitted when justified.
- Keep light/dark modes and existing branding behavior working. Support Marketplace (travel and booking), Partner (hotel operations) and Console (platform oversight) through explicit theme boundaries. Future visual identities can override shared semantic tokens; do not introduce new branding in parity slices.
- Portaled dialogs, menus and popovers must inherit the correct experience theme. Test focus trapping, dismissal, stacking and color contrast in each mode.

## Modern CSS defaults

Use Grid/Flexbox, logical properties, custom properties, native nesting where supported by the target browsers, container queries for component layouts where appropriate, and clamp() for fluid sizing when justified. Prefer CSS to JavaScript for responsive layouts and motion. Use @supports or fallbacks for non-baseline features and respect prefers-reduced-motion. Establish the actual browser support matrix in CSS-CP01 rather than assuming every modern feature is available.

- Avoid CSS-in-JS, new utility frameworks, arbitrary design values, deeply nested selectors, broad global selectors, unnecessary !important and new preprocessors.
- Do not add inline style declarations for static design. Dynamic geometry or externally supplied brand values may use bounded CSS custom properties when necessary.
- Use accessible semantic HTML, visible focus indicators, readable contrast and non-color status indicators. Target WCAG 2.2 AA; validate with keyboard checks and automated accessibility checks where tooling is available.

## Transitional interoperability

Tailwind, its Vite plugin, tw-animate-css, tailwind-merge, class-variance-authority and existing component tooling must remain until their usages are audited. Do not remove dependencies simply because one component was converted. Replace @apply and utility-driven animation/state rules only with equivalent behavior; verify hover, active, disabled, focus-visible, data-state, responsive and dark styles. Do not introduce fresh Tailwind utility strings into migrated components except a documented, temporary compatibility exception.

## Checkpoints

| ID       | Scope                                                                            | Exit evidence                                                                                                          |
| -------- | -------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| CSS-CP00 | Contract, current baseline inventory, migration sequence                         | Review documentation; no runtime changes                                                                               |
| CSS-CP01 | Extract native tokens and base foundation, establish baselines and visual checks | No unintended visual/behavior change; build/lint/tests recorded                                                        |
| CSS-CP02 | Shared primitives, one bounded slice at a time                                   | Consumer audit; keyboard and variant parity; regression evidence                                                       |
| CSS-CP03 | Customer marketplace and account styling                                         | Search, hotel detail, booking and payment return flows preserved                                                       |
| CSS-CP04 | Receptionist, manager, hotel admin and platform console styling                  | Role-specific navigation and key operational flows preserved                                                           |
| CSS-CP05 | Tailwind removal and cutover                                                     | Full usage audit, no Tailwind directives or unresolved utility consumers; clean install, build and regression evidence |

After CSS-CP05 approval, start the React-to-Svelte foundation as a distinct migration. Do not bundle framework, transport or runtime changes into styling PRs.

## Definition of done for each converted slice

1. Identify changed components, their callers, variants and expected states; capture baseline.
2. Convert styling only; preserve public props, route URLs, events, behavior and API data.
3. Compare desktop and mobile (including narrow 390px), light/dark and keyboard states; include loading/error/empty/disabled where relevant. Review overflow, reduced motion and focus.
4. Run the committed package manager's lint, format check, type check, build and non-watch tests; report exact commands and results, including blockers. Track any needed browser/visual test tooling separately before claiming parity.
5. Record remaining Tailwind usage, bundle size changes (compressed and raw when feasible), known deviations and rollback path. No performance claims without measurements.
6. Stop at the agreed checkpoint and request review; do not delete the legacy styling until all consumers are converted and independently reviewed.
