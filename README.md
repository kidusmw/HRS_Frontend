# StayFinder frontend

Repository Foundation — legacy relocation and Bun workspace.

The React application remains under `apps/legacy`. Application source, package manifest, tests, assets and historical deployment files are unchanged. The root is now a Bun workspace using the isolated linker and a generated, committed lockfile.

## Development

Use Node.js 22.x and Bun 1.5.0. From the repository root:

```sh
bun install --frozen-lockfile
npm run test -- --run
npm run build
npm run dev
```

npm is used only for script execution, not dependency installation. The nested legacy npm lockfile remains unchanged as migration parity evidence. Do not use it to install within the active workspace; the qualification workflow creates a separate npm control outside the active workspace.

The first qualification run (52174915737) generated the committed Bun lockfile and matched resolved dependency edge reports and SHA-256 build output with the npm baseline. The new committed configuration must independently pass the actual frozen install, root script delegation and protected Vercel preview. The dependency-edge comparison does not prove identical peer-instance topology. Blocked dependency lifecycle scripts are reported rather than automatically trusted.

For optional local backend connectivity, create `apps/legacy/.env.local` with the authorized `VITE_API_BASE_URL`. The default remains `http://localhost:8000/api`.

## Hosting

Vercel uses the root install command with Bun 1.5.0, runs the legacy Node-based tests/build via root scripts and serves `apps/legacy/dist`. Existing SPA rewrite and deployment protection are unchanged. No public release or Laravel integration is authorized.

The historical Dockerfile and .dockerignore remain preserved. The Dockerfile refers to /app/build and an absent ../nginx/default.conf. Render and other external consumers are unqualified; resolve their status before promotion to main. Existing npm audit findings and bundle-size warnings are separate debt. Authenticated application/API behavior remains deferred.

## Integration policy

Implementation branches target develop after technical qualification. Independent review of the complete Repository Foundation and explicit owner approval are required before promotion into main. Real SvelteKit and shared packages will be added in subsequent bounded changes.
