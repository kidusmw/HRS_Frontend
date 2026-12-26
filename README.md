# StayFinder (HRS) Frontend

React + TypeScript + Vite+ frontend for the **Hotel Reservation System (StayFinder)**.

## Requirements

- Node.js **22.22.0** (tooling runtime)
- Bun **1.5.0** (package manager)
- Vite+ **1.12.0** (project-local CLI)

## Setup

Install dependencies:

```bash
bun install --frozen-lockfile
```

Create an env file (recommended):

```bash
cp .env.example .env.local
```

## Environment variables

- `VITE_API_BASE_URL`: Backend API base URL.
  - Default (if unset): `http://localhost:8000/api`

Example `.env.local`:

```bash
VITE_API_BASE_URL=http://localhost:8000/api
```

## Run (development)

```bash
bun run dev
```

## Build (production)

```bash
bun run build
```

## Notes

- The app can apply **system branding** (title + favicon) by calling `GET /system/settings` on startup (see `src/main.tsx`).

## Vite / React plugins

Vite supports multiple React plugins:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) (Babel)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) (SWC)

### React Compiler

The React Compiler is currently not compatible with SWC. See [this issue](https://github.com/vitejs/vite-plugin-react/issues/428) for tracking the progress.

## Quality checks

```sh
bun run lint
bun run format:check
bun run typecheck
bun run test run
```

Use `bun run format` to format deliberately scoped work. See AGENTS.md and STYLE.md. The R01 candidate retains the existing React application and Tailwind until their own checkpoints; CSS-CP01-R02 upgrades the compiler to TypeScript 7.1.2; the lint and formatting debt must be reviewed before integration.
