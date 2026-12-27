# StayFinder frontend

Repository Foundation — legacy relocation

The existing React application is preserved under `apps/legacy`. Its source, tests, public assets, package manifest, npm lockfile, TypeScript/Vite/Vitest configs and historical deployment files are unchanged from the approved baseline.

## Legacy development and verification

Use Node.js 22.x and npm. From the repository root:

```sh
npm run legacy:install
npm run test -- --run
npm run build
npm run dev
```

The root scripts delegate to the legacy directory, including its existing dependency lockfile. Do not install legacy dependencies at the repository root or upgrade them during relocation.

For optional local backend connectivity, create `apps/legacy/.env.local` with `VITE_API_BASE_URL` set to the authorized API base URL. The existing default remains `http://localhost:8000/api`. No backend credentials or URL are configured by this change.

## Hosting baseline

- Before: main commit `5a9c8ab40abbfc7a0bf47d2866ea5645af6f4326`, Vercel deployment `dpl_G9aioQSwYRoDBfTH2ZPRyp9AM6H2`; 18 tests passed, TypeScript/Vite build passed, output `dist`.
- After (candidate): repository root remains the Vercel build root; `vercel.json` installs from `apps/legacy/package-lock.json`, runs the same tests/build, and serves `apps/legacy/dist`. The SPA rewrite is unchanged. Existing routes remain owned by React.
- Vercel project Node version: 22.x. All-deployment authentication remains enabled. No public release or Laravel integration is authorized by relocation.
- Baseline output: `index-Bb7ojtPG.js` (1,807.57 kB; 522.20 kB gzip), `index-DS2M9KND.css` (80.27 kB; 13.94 kB gzip). Compare emitted artifacts after relocation, including Tailwind source discovery and public assets.
- Existing qualifications: missing assets may return the SPA HTML; 33 npm audit findings were reported, and the JavaScript chunk exceeds the warning threshold. These are separate from relocation.
- The historical Dockerfile and .dockerignore are retained under `apps/legacy`. The Dockerfile refers to /app/build and an absent ../nginx/default.conf; it is not the verified Vercel build path. Render and any external deployment consumers have not been qualified for the new layout; verify or explicitly resolve their status before merging.

## Workspace transition

This is a relocation-only candidate, not a completed Bun workspace. The target is root Bun orchestration, `apps/web`, `packages/views`, and `packages/contracts`. Activate these when real packages and a generated frozen Bun lockfile can be verified; do not commit a fabricated lockfile or empty scaffolding. The existing npm lockfile is retained as active deployment input and baseline evidence until dependency/deployment parity and the approved transition are established.

Before merging, independently verify the relocated build/tests, emitted assets, deep-link serving, and deployment paths. Actual backend integration remains deferred.
