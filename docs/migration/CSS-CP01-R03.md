# CSS-CP01-R03 — Formatting and lint regression gate

Base: CSS-CP01-R02 commit 0b593b09c93acd91fc87bf025fcaacc7b134d761. Status: candidate pending final committed CI and independent review.

## Mechanical formatting

Oxfmt formatted 185 files in commit 7471c5919ccb2a22c60258650a2394e60d01e74a. The generated blobs were verified against CI hashes. Package manifest key order changed, but dependencies, scripts at the formatting checkpoint and lockfile did not change. No lint auto-fixes or business logic changes were intended. A broad mechanical change still requires review, especially JSX whitespace and styling.

## Lint inventory and policy

- Before and after formatting, the raw scan reported 166 errors and 151 warnings. All file/rule/severity/message group counts matched.
- The committed inventory records 317 findings in 264 distinct fingerprints across the existing codebase, with 132 active rules reported by Oxlint.
- A fingerprint includes repository-relative path, rule, severity, message, a SHA-256 hash of the trimmed diagnostic source line and multiplicity. Line numbers may shift without creating new debt; a changed source line with an existing finding requires review.
- The gate rejects new findings, requires stale baseline entries to be removed, rejects a decreased rule count, and rejects baseline growth against the PR base. Initial baseline introduction is permitted only for the pinned R02 base.
- Raw lint and `vp check` retain their original strict reporting. This is a ratchet, not a clean bill of health. Fingerprints cannot distinguish identical occurrences within a file, and the count of active rules cannot prove rule equivalence; review of rule configuration, exclusions, baseline and gate modifications remains essential.

## Verification

- [Formatting preview](https://github.com/kidusmw/HRS_Frontend/actions/runs/51977394495): formatting completed; the preview stopped at a byte-equality assertion on the reordered manifest. The manifest was subsequently checked semantically and all 185 formatted blobs verified.
- [Gate preview](https://github.com/kidusmw/HRS_Frontend/actions/runs/51977902734): frozen install, five gate self-tests, lint inventory and formatting, type checking and production build passed. All 14 application tests passed, but the Vitest run failed because it discovered the Node-only gate test suite. Rename that suite outside Vitest's default discovery pattern, and run it separately via Node.
- The final workflow adds a temporary intentional lint violation to verify rejection by the actual gate, in addition to its self-tests. Run the committed candidate before approval.

## Commands

```sh
bun install --frozen-lockfile
bun run lint:gate
bun run format:check
bun run typecheck
bun run build
bun run test run
bun run test:lint-gate
```

The R04 portable TypeScript slice should reduce existing debt as appropriate, not automatically replace `any` with `unknown` without narrowing or change the public API contracts. Browser and asset parity, dependency security, and independent review remain outstanding. No automatic merge.
