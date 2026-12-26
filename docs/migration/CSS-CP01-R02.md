# CSS-CP01-R02 — TypeScript 7 native compiler

Base: R01 candidate 3dd2d8a4489a1a44b324350d4264aa2adfbde42f. Status: candidate, awaiting review and fresh committed CI.

## Changes

Pin TypeScript 7.1.2 and commit the Bun-generated lockfile. Preserve all compiler options, project references, scripts, runtime dependency declarations, React and Tailwind. Update documentation and native CI compiler-version evidence. No application source changes.

## Evidence

- [First preview](https://github.com/kidusmw/HRS_Frontend/actions/runs/51975816059): requested 7.1.0 could not resolve.
- [Second preview](https://github.com/kidusmw/HRS_Frontend/actions/runs/51975930279): registry latest tag 7.1.2, inconsistent versions listing.
- [Third preview](https://github.com/kidusmw/HRS_Frontend/actions/runs/51976039617): installed TypeScript 7.1.2, frozen installation, typecheck, build and 14/14 tests passed. Native lint remained 166 errors and 151 warnings, matching R01 counts (not proof of diagnostic identity). No strictness changes or new suppressions.
- Same preview job reported baseline tsc -b real 7.675s and native tsc -b real 0.815s. Approx. 9.4x difference; not a controlled benchmark because build cache state was not explicitly reset between compiler versions. Vite production bundling 978ms. Do not generalize to customer runtime performance.

## Remaining gates

Run the committed candidate with a clean frozen lockfile, review dependency resolution and compatibility, resolve or independently disposition lint/format debt, verify browser and asset parity and security findings. TypeScript 7 is mandatory for future Svelte migration; Svelte-specific diagnostics must be validated then. No automatic merge.
